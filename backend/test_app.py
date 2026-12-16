import os
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

import app as kitchenpulse


class KitchenPulseApiTests(unittest.TestCase):
    def setUp(self):
        self.directory = tempfile.TemporaryDirectory()
        self.original_database = kitchenpulse.DATABASE
        kitchenpulse.DATABASE = Path(self.directory.name) / "test.db"
        kitchenpulse.initialize_db()
        self.client = kitchenpulse.app.test_client()

    def tearDown(self):
        kitchenpulse.DATABASE = self.original_database
        self.directory.cleanup()

    def test_import_is_inert_and_wsgi_initializes_demo_database(self):
        database_path = Path(self.directory.name) / "wsgi.db"
        environment = os.environ.copy()
        environment["KITCHENPULSE_DB_PATH"] = str(database_path)
        project_root = Path(__file__).resolve().parents[1]

        subprocess.run(
            [sys.executable, "-c", "import backend.app"],
            cwd=project_root,
            env=environment,
            check=True,
        )
        self.assertFalse(database_path.exists())

        subprocess.run(
            [sys.executable, "-c", "import backend.wsgi"],
            cwd=project_root,
            env=environment,
            check=True,
        )
        db = sqlite3.connect(database_path)
        try:
            count = db.execute("SELECT COUNT(*) FROM tickets").fetchone()[0]
        finally:
            db.close()
        self.assertEqual(count, 8)

    def test_create_ticket_calculates_priority_sla_and_initial_log(self):
        response = self.client.post("/api/tickets", json={
            "outlet_name": "Madhapur Kitchen",
            "equipment_category": "Chiller / Freezer",
            "issue_summary": "Walk-in unit is warm",
            "reported_by": "Test Manager",
            "priority": "Standard",
        })

        self.assertEqual(response.status_code, 201)
        ticket = response.get_json()
        self.assertEqual(ticket["ticket_code"], "KP-109")
        self.assertEqual(ticket["priority"], "Critical")
        self.assertEqual(ticket["status"], "Open")
        self.assertEqual(ticket["sla_state"], "ON TRACK")
        logs = self.client.get(f"/api/tickets/{ticket['id']}/logs").get_json()
        self.assertEqual(len(logs), 1)
        self.assertIsNone(logs[0]["status_from"])
        self.assertEqual(logs[0]["note"], "Ticket raised by Test Manager")

    def test_queue_orders_breached_then_escalating_then_resolved(self):
        data = self.client.get("/api/tickets").get_json()

        self.assertEqual(data["tickets"][0]["ticket_code"], "KP-101")
        self.assertEqual(data["tickets"][0]["sla_state"], "SLA BREACHED")
        self.assertEqual(data["tickets"][-1]["status"], "Resolved")
        self.assertEqual(data["summary"]["breached_count"], 1)
        self.assertEqual(data["summary"]["escalating_count"], 2)
        self.assertEqual(data["summary"]["resolved_count"], 2)

    def test_patch_appends_audit_log_and_rejects_invalid_status(self):
        response = self.client.patch("/api/tickets/101", json={
            "status": "Technician Assigned",
            "assigned_vendor": "CoolTech Refrigeration",
            "note": "Dispatch confirmed",
        })

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json()["assigned_vendor"], "CoolTech Refrigeration")
        logs = self.client.get("/api/tickets/101/logs").get_json()
        self.assertEqual(logs[-1]["status_from"], "Open")
        self.assertEqual(logs[-1]["status_to"], "Technician Assigned")
        self.assertEqual(logs[-1]["note"], "Dispatch confirmed")
        invalid = self.client.patch("/api/tickets/101", json={"status": "Waiting"})
        self.assertEqual(invalid.status_code, 400)

    def test_reset_demo_restores_eight_tickets(self):
        self.client.post("/api/tickets", json={
            "outlet_name": "Madhapur Kitchen",
            "equipment_category": "POS / Billing",
            "issue_summary": "Test ticket",
            "reported_by": "Test Manager",
        })

        response = self.client.post("/api/reset-demo")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.get_json()["tickets"]), 8)
        self.assertEqual(response.get_json()["tickets"][0]["ticket_code"], "KP-101")

    def test_serves_built_frontend_and_keeps_unknown_api_routes_json(self):
        original_frontend_dist = kitchenpulse.FRONTEND_DIST
        frontend_directory = Path(self.directory.name) / "dist"
        assets_directory = frontend_directory / "assets"
        assets_directory.mkdir(parents=True)
        (frontend_directory / "index.html").write_text("<main>KitchenPulse</main>", encoding="utf-8")
        (assets_directory / "app.js").write_text("window.kitchenpulse = true;", encoding="utf-8")
        kitchenpulse.FRONTEND_DIST = frontend_directory
        try:
            page = self.client.get("/")
            asset = self.client.get("/assets/app.js")
            missing_api = self.client.get("/api/not-a-route")
        finally:
            kitchenpulse.FRONTEND_DIST = original_frontend_dist

        self.assertEqual(page.status_code, 200)
        self.assertIn(b"KitchenPulse", page.data)
        self.assertEqual(asset.status_code, 200)
        self.assertIn(b"window.kitchenpulse", asset.data)
        self.assertEqual(missing_api.status_code, 404)
        self.assertEqual(missing_api.get_json()["error"], "Not found.")
        page.close()
        asset.close()


if __name__ == "__main__":
    unittest.main()
