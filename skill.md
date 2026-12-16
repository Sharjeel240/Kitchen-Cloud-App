---
name: kitchenpulse-operations
description: Use when changing KitchenPulse tickets, SLA rules, dispatch workflows, audit history, demo fixtures, or related documentation.
---

# KitchenPulse operations domain

This document is the domain reference for KitchenPulse. The invokable operations skill is at `.agents/skills/kitchenpulse-operations/SKILL.md`; it points contributors here for the current business rules. Use `.agents/skills/kitchenpulse-testing/SKILL.md` for test and smoke-check procedures. Use `.agents/skills/kitchenpulse-vercel-deploy/SKILL.md` for Vercel frontend deployment and backend-origin configuration.

## Ticket lifecycle

- Ticket statuses, in display order: `Open` → `Technician Assigned` → `In Progress` → `Resolved`.
- Allowed outlets: Madhapur Kitchen, Gachibowli Kitchen, Kondapur Kitchen, and Banjara Hills Kitchen.
- Allowed equipment: Chiller / Freezer, Gas / Exhaust, POS / Billing, and Plumbing / Electrical.
- The database stores an integer ID. The public display code is `KP-` followed by that ID (the eight initial demo records are `KP-101` through `KP-108`).
- Outlet managers can submit without an account. Central operations can assign a vendor, change status, and add notes from the ticket drawer.

## Backend-owned SLA policy

| Equipment category | Priority | Deadline from creation |
| --- | --- | --- |
| Chiller / Freezer | Critical | 2 hours |
| Gas / Exhaust | Critical | 2 hours |
| POS / Billing | High | 4 hours |
| Plumbing / Electrical | Standard | 24 hours |

The client may preview this policy, but `backend/app.py` recalculates it when a ticket is created. For every non-resolved ticket, the live state is:

- Less than 0 seconds remaining: `SLA BREACHED`.
- 0 through 1,800 seconds remaining: `ESCALATING SOON`.
- More than 1,800 seconds remaining: `ON TRACK`.
- A `Resolved` ticket is always `RESOLVED`, regardless of its original deadline.

The API computes state when it returns a ticket; the browser updates countdown labels every second and refreshes the API queue periodically. This MVP does not send email/SMS alerts, run a background escalation worker, or automatically change ticket status when a deadline passes. Describe these as future integrations, not implemented behavior.

## Dispatch and history

- Creation records the reporter and adds a first audit event with a null `status_from`, `status_to = Open`, and `Ticket raised by <name>`.
- Updates to status, vendor assignment, or a provided note are recorded in `ticket_logs`. Preserve chronological ordering when reading history.
- The preset vendor list is maintained in the frontend. The backend accepts a custom vendor string, so new presets do not require a database enum migration.
- Use UTC ISO-8601 timestamps in backend-generated values. Keep seeded events and newly written audit events comparable and chronological.

## Demo fixture rules

`initialize_db()` seeds the database only when it contains no tickets. The reset endpoint recreates eight records with deadlines relative to reset time:

- `KP-101`: breached chiller ticket at Gachibowli.
- `KP-102` and `KP-103`: tickets nearing SLA at Madhapur and Kondapur.
- `KP-104` through `KP-106`: on-track tickets across Open and In Progress.
- `KP-107` and `KP-108`: resolved tickets with complete status history.

After a local backend starts, use `GET /api/tickets` to confirm eight records, `open_count: 6`, one breached, two escalating, and two resolved. Use `POST /api/reset-demo` to refresh relative deadlines during testing; it deletes all current tickets and logs, so never call it against real or shared data. These fixtures come from Flask, not the static frontend; a Vercel deployment needs a working `VITE_API_URL` to display them.

## Change checklist

1. Identify the source-of-truth implementation and any existing test before editing.
2. Make business-rule changes in the backend first; then update frontend previews/badges and seed scenarios.
3. Add a focused test for the changed boundary or side effect (especially SLA boundaries and audit ordering).
4. Update `docs/features.md`, `docs/api.md` when relevant, and this file when a domain rule changes.
5. Add a dated `log.md` entry and run the backend tests and frontend production build.

## Testing the application

- Run backend unit tests from `backend` with `python -m unittest -v`. The suite uses isolated temporary SQLite files.
- Build the frontend from `frontend` with `npm run build`.
- For an end-to-end smoke check, start Flask and Vite in separate terminals, confirm `GET /api/health` returns `{"status":"ok"}`, then open `http://localhost:5173` and verify the seeded queue loads.
- Use `.agents/skills/kitchenpulse-testing/SKILL.md` for the repeatable checklist, browser checks, and runtime API map.

## Related project skills

- **`kitchenpulse-operations`** — ticket lifecycle, priority/SLA rules, dispatch, audit history, and demo fixtures.
- **`kitchenpulse-testing`** — backend tests, frontend build, API smoke checks, and safe test-data handling.
- **`kitchenpulse-vercel-deploy`** — Vercel SPA hosting, Render API connectivity, CORS, and deployment checks.

Routine Vercel deployment should use the Vercel deployment skill together with the testing skill; consult the operations skill when changing business rules.
