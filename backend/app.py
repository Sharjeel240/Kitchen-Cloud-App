from datetime import datetime, timedelta, timezone
from contextlib import contextmanager
import os
from pathlib import Path
import sqlite3

from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS


BASE_DIR = Path(__file__).resolve().parent
DATABASE = Path(os.environ.get("KITCHENPULSE_DB_PATH", BASE_DIR / "kitchenpulse.db")).resolve()
FRONTEND_DIST = BASE_DIR.parent / "frontend" / "dist"
CORS_ORIGINS = [
    origin.strip()
    for origin in os.environ.get(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    ).split(",")
    if origin.strip()
]
OUTLETS = [
    "Madhapur Kitchen",
    "Gachibowli Kitchen",
    "Kondapur Kitchen",
    "Banjara Hills Kitchen",
]
EQUIPMENT = [
    "Chiller / Freezer",
    "Gas / Exhaust",
    "POS / Billing",
    "Plumbing / Electrical",
]
STATUSES = ["Open", "Technician Assigned", "In Progress", "Resolved"]
SLA_RULES = {
    "Chiller / Freezer": ("Critical", 2),
    "Gas / Exhaust": ("Critical", 2),
    "POS / Billing": ("High", 4),
    "Plumbing / Electrical": ("Standard", 24),
}

app = Flask(__name__)
CORS(app, origins=CORS_ORIGINS)


@contextmanager
def connect_db():
    DATABASE.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(DATABASE)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    try:
        with connection:
            yield connection
    finally:
        connection.close()


def isoformat(value):
    return value.isoformat(timespec="seconds")


def parse_datetime(value):
    parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(timezone.utc)


def initialize_db():
    with connect_db() as db:
        db.executescript(
            """
            CREATE TABLE IF NOT EXISTS tickets (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                outlet_name TEXT NOT NULL,
                equipment_category TEXT NOT NULL,
                priority TEXT NOT NULL,
                issue_summary TEXT NOT NULL,
                reported_by TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'Open',
                sla_deadline DATETIME NOT NULL,
                assigned_vendor TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            );
            CREATE TABLE IF NOT EXISTS ticket_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                ticket_id INTEGER NOT NULL,
                status_from TEXT,
                status_to TEXT NOT NULL,
                note TEXT,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(ticket_id) REFERENCES tickets(id) ON DELETE CASCADE
            );
            """
        )
        if db.execute("SELECT COUNT(*) FROM tickets").fetchone()[0] == 0:
            seed_demo_data(db)


def seed_demo_data(db):
    now = datetime.now(timezone.utc).replace(microsecond=0)
    seed_tickets = [
        ("Gachibowli Kitchen", "Chiller / Freezer", "Open", "Walk-in chiller holding at 12°C", "Ananya Rao", -20, None),
        ("Madhapur Kitchen", "Gas / Exhaust", "Technician Assigned", "Exhaust hood vibration and weak extraction", "Rohit Mehta", 12, "SafeFlame Gas Works"),
        ("Kondapur Kitchen", "POS / Billing", "Open", "Front counter POS terminal will not print receipts", "Sana Khan", 24, None),
        ("Banjara Hills Kitchen", "Plumbing / Electrical", "Open", "Prep sink drain is backing up", "Vikram Das", 720, None),
        ("Madhapur Kitchen", "Chiller / Freezer", "In Progress", "Under-counter freezer door seal is loose", "Priya Nair", 96, "CoolTech Refrigeration"),
        ("Gachibowli Kitchen", "POS / Billing", "Open", "Kitchen display screen intermittently disconnects", "Arjun Reddy", 160, None),
        ("Kondapur Kitchen", "Gas / Exhaust", "Resolved", "Burner ignition was inconsistent on line two", "Maya Iyer", -180, "SafeFlame Gas Works"),
        ("Banjara Hills Kitchen", "Plumbing / Electrical", "Resolved", "Dishwasher outlet tripped during service", "Neel Shah", -360, "QuickFix Facility Services"),
    ]

    for index, (outlet, equipment, status, issue, manager, deadline_minutes, vendor) in enumerate(seed_tickets):
        deadline = now + timedelta(minutes=deadline_minutes)
        priority, _ = SLA_RULES[equipment]
        created_at = deadline - timedelta(hours=SLA_RULES[equipment][1])
        cursor = db.execute(
            """
            INSERT INTO tickets
                (id, outlet_name, equipment_category, priority, issue_summary,
                 reported_by, status, sla_deadline, assigned_vendor, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                101 + index, outlet, equipment, priority, issue, manager, status,
                isoformat(deadline), vendor, isoformat(created_at),
            ),
        )
        ticket_id = cursor.lastrowid
        initial_note = f"Ticket raised by {manager}"
        db.execute(
            "INSERT INTO ticket_logs (ticket_id, status_from, status_to, note, updated_at) VALUES (?, NULL, 'Open', ?, ?)",
            (ticket_id, initial_note, isoformat(created_at)),
        )
        if status in ("Technician Assigned", "In Progress", "Resolved"):
            assigned_at = created_at + timedelta(minutes=8)
            db.execute(
                "INSERT INTO ticket_logs (ticket_id, status_from, status_to, note, updated_at) VALUES (?, 'Open', 'Technician Assigned', ?, ?)",
                (ticket_id, f"Assigned to {vendor or 'service partner'}", isoformat(assigned_at)),
            )
        if status in ("In Progress", "Resolved"):
            progress_at = created_at + timedelta(minutes=22)
            db.execute(
                "INSERT INTO ticket_logs (ticket_id, status_from, status_to, note, updated_at) VALUES (?, 'Technician Assigned', 'In Progress', ?, ?)",
                (ticket_id, "Technician is on site and diagnosing the issue", isoformat(progress_at)),
            )
        if status == "Resolved":
            resolved_at = created_at + timedelta(minutes=45)
            db.execute(
                "INSERT INTO ticket_logs (ticket_id, status_from, status_to, note, updated_at) VALUES (?, 'In Progress', 'Resolved', ?, ?)",
                (ticket_id, "Repair completed and verified by outlet manager", isoformat(resolved_at)),
            )


def get_sla(ticket):
    if ticket["status"] == "Resolved":
        return "RESOLVED", 0
    remaining = (parse_datetime(ticket["sla_deadline"]) - datetime.now(timezone.utc)).total_seconds()
    if remaining < 0:
        return "SLA BREACHED", remaining
    if remaining <= 30 * 60:
        return "ESCALATING SOON", remaining
    return "ON TRACK", remaining


def ticket_json(ticket):
    result = dict(ticket)
    result["ticket_code"] = f"KP-{result['id']}"
    result["sla_state"], result["time_remaining_seconds"] = get_sla(result)
    return result


def error(message, status):
    return jsonify({"error": message}), status


@app.get("/api/health")
def health():
    return jsonify({"status": "ok"})


@app.get("/", defaults={"path": ""})
@app.get("/<path:path>")
def serve_frontend(path):
    if path == "api" or path.startswith("api/"):
        return error("Not found.", 404)
    if not FRONTEND_DIST.is_dir():
        return error("Frontend build not found.", 404)
    if path.startswith("assets/"):
        return send_from_directory(FRONTEND_DIST, path)
    return send_from_directory(FRONTEND_DIST, "index.html")


@app.get("/api/tickets")
def list_tickets():
    clauses = []
    values = []
    status_filter = request.args.get("status", "").strip()
    outlet_filter = request.args.get("outlet", "").strip()
    if status_filter and status_filter != "All":
        if status_filter not in STATUSES:
            return error("Invalid status filter.", 400)
        clauses.append("status = ?")
        values.append(status_filter)
    if outlet_filter and outlet_filter != "All":
        if outlet_filter not in OUTLETS:
            return error("Invalid outlet filter.", 400)
        clauses.append("outlet_name = ?")
        values.append(outlet_filter)

    where = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    with connect_db() as db:
        tickets = [ticket_json(row) for row in db.execute(
            f"SELECT * FROM tickets {where}", values
        ).fetchall()]
        all_tickets = [ticket_json(row) for row in db.execute("SELECT * FROM tickets").fetchall()]

    urgency = {"SLA BREACHED": 0, "ESCALATING SOON": 1, "ON TRACK": 2, "RESOLVED": 3}
    tickets.sort(key=lambda ticket: (
        urgency[ticket["sla_state"]],
        ticket["sla_deadline"] if ticket["sla_state"] != "RESOLVED" else "",
    ))
    summary = {
        "open_count": sum(t["status"] != "Resolved" for t in all_tickets),
        "breached_count": sum(t["sla_state"] == "SLA BREACHED" for t in all_tickets),
        "escalating_count": sum(t["sla_state"] == "ESCALATING SOON" for t in all_tickets),
        "resolved_count": sum(t["status"] == "Resolved" for t in all_tickets),
    }
    return jsonify({"tickets": tickets, "summary": summary})


@app.post("/api/tickets")
def create_ticket():
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return error("A JSON request body is required.", 400)
    outlet = payload.get("outlet_name")
    equipment = payload.get("equipment_category")
    issue = payload.get("issue_summary")
    reported_by = payload.get("reported_by")
    if outlet not in OUTLETS:
        return error("Select a valid outlet.", 400)
    if equipment not in EQUIPMENT:
        return error("Select a valid equipment category.", 400)
    if not isinstance(issue, str) or not issue.strip() or len(issue.strip()) > 500:
        return error("Issue summary is required and must be 500 characters or fewer.", 400)
    if not isinstance(reported_by, str) or not reported_by.strip() or len(reported_by.strip()) > 120:
        return error("Manager name is required and must be 120 characters or fewer.", 400)

    now = datetime.now(timezone.utc).replace(microsecond=0)
    priority, sla_hours = SLA_RULES[equipment]
    deadline = now + timedelta(hours=sla_hours)
    with connect_db() as db:
        cursor = db.execute(
            """
            INSERT INTO tickets
                (outlet_name, equipment_category, priority, issue_summary,
                 reported_by, status, sla_deadline, created_at)
            VALUES (?, ?, ?, ?, ?, 'Open', ?, ?)
            """,
            (outlet, equipment, priority, issue.strip(), reported_by.strip(), isoformat(deadline), isoformat(now)),
        )
        ticket_id = cursor.lastrowid
        db.execute(
            "INSERT INTO ticket_logs (ticket_id, status_from, status_to, note, updated_at) VALUES (?, NULL, 'Open', ?, ?)",
            (ticket_id, f"Ticket raised by {reported_by.strip()}", isoformat(now)),
        )
        ticket = ticket_json(db.execute("SELECT * FROM tickets WHERE id = ?", (ticket_id,)).fetchone())
    return jsonify(ticket), 201


@app.patch("/api/tickets/<int:ticket_id>")
def update_ticket(ticket_id):
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return error("A JSON request body is required.", 400)
    if not any(key in payload for key in ("status", "assigned_vendor", "note")):
        return error("Provide a status, assigned_vendor, or note to update.", 400)
    if "status" in payload and payload["status"] not in STATUSES:
        return error("Select a valid status.", 400)
    vendor = payload.get("assigned_vendor")
    if vendor is not None and (not isinstance(vendor, str) or len(vendor.strip()) > 160):
        return error("Vendor name must be 160 characters or fewer.", 400)
    note = payload.get("note", "")
    if not isinstance(note, str) or len(note.strip()) > 1000:
        return error("Note must be 1000 characters or fewer.", 400)

    with connect_db() as db:
        existing = db.execute("SELECT * FROM tickets WHERE id = ?", (ticket_id,)).fetchone()
        if existing is None:
            return error("Ticket not found.", 404)
        new_status = payload.get("status", existing["status"])
        new_vendor = vendor.strip() if isinstance(vendor, str) and vendor.strip() else None
        vendor_changed = "assigned_vendor" in payload and new_vendor != existing["assigned_vendor"]
        status_changed = new_status != existing["status"]
        db.execute(
            "UPDATE tickets SET status = ?, assigned_vendor = ? WHERE id = ?",
            (new_status, new_vendor if "assigned_vendor" in payload else existing["assigned_vendor"], ticket_id),
        )
        if status_changed or vendor_changed or note.strip():
            log_note = note.strip() or (f"Vendor assigned: {new_vendor}" if vendor_changed and new_vendor else
                                        "Vendor assignment cleared" if vendor_changed else None)
            db.execute(
                "INSERT INTO ticket_logs (ticket_id, status_from, status_to, note, updated_at) VALUES (?, ?, ?, ?, ?)",
                (
                    ticket_id,
                    existing["status"],
                    new_status,
                    log_note,
                    isoformat(datetime.now(timezone.utc).replace(microsecond=0)),
                ),
            )
        updated = ticket_json(db.execute("SELECT * FROM tickets WHERE id = ?", (ticket_id,)).fetchone())
    return jsonify(updated)


@app.get("/api/tickets/<int:ticket_id>/logs")
def ticket_logs(ticket_id):
    with connect_db() as db:
        if db.execute("SELECT 1 FROM tickets WHERE id = ?", (ticket_id,)).fetchone() is None:
            return error("Ticket not found.", 404)
        logs = [dict(row) for row in db.execute(
            "SELECT * FROM ticket_logs WHERE ticket_id = ? ORDER BY updated_at ASC, id ASC",
            (ticket_id,),
        ).fetchall()]
    return jsonify(logs)


@app.post("/api/reset-demo")
def reset_demo():
    with connect_db() as db:
        db.execute("DELETE FROM ticket_logs")
        db.execute("DELETE FROM tickets")
        db.execute("DELETE FROM sqlite_sequence WHERE name IN ('tickets', 'ticket_logs')")
        seed_demo_data(db)
        tickets = [ticket_json(row) for row in db.execute("SELECT * FROM tickets ORDER BY id").fetchall()]
    return jsonify({"message": "Demo data reset.", "tickets": tickets})


if __name__ == "__main__":
    initialize_db()
    app.run(host="127.0.0.1", port=5000)
