# Product features

KitchenPulse coordinates maintenance for four cloud-kitchen outlets. It has two views in one React application; both use the same Flask REST API and SQLite database.

## Outlet manager portal

- Submit a maintenance ticket by selecting an outlet and equipment category, describing the issue, and entering the reporter's name.
- The category selector previews the server policy's priority and response window. Priority is calculated again by the API and cannot be selected or overridden in the form.
- A successful submission returns a `KP-<id>` reference, current SLA countdown, and four-step status stepper.
- Quick Track searches loaded tickets by display ID, outlet name, or issue text. It shows current status and live SLA state without requiring sign-in.
- The view displays up to six matching tickets at a time.

## Central operations command

- Four summary cards show active (not resolved), breached, escalating-soon, and resolved ticket counts across all outlets.
- Status and outlet filters narrow the displayed queue. Summary counts remain global so filters do not hide overall operational pressure.
- The queue orders active tickets by urgency: breached first, escalating soon next, then on-track tickets by earliest deadline; resolved tickets are last.
- SLA countdown labels tick in the browser, and queue data refreshes from the API periodically.
- Reset Demo Data recreates the original eight relative-time examples after explicit confirmation. It is intended only for local demos.

## Ticket management and audit

- Manage opens a slide-over ticket detail view with reporter, issue, outlet, equipment, priority, and live SLA state.
- Operations can assign one of the preset service partners or enter a custom vendor, change ticket status, and add an optional note.
- The chronological audit timeline includes creation, status changes, vendor updates, and notes. Updates are sent to the API and persisted in SQLite.

Preset service partners:

- CoolTech Refrigeration
- SafeFlame Gas Works
- PosiFix IT Support
- QuickFix Facility Services

## Automatic priority and SLA

| Equipment | Priority | SLA |
| --- | --- | --- |
| Chiller / Freezer | Critical | 2 hours |
| Gas / Exhaust | Critical | 2 hours |
| POS / Billing | High | 4 hours |
| Plumbing / Electrical | Standard | 24 hours |

For unresolved tickets, a negative remaining time is `SLA BREACHED`; 0–30 minutes inclusive is `ESCALATING SOON`; more than 30 minutes is `ON TRACK`. Resolved tickets report `RESOLVED`. The API returns the state and remaining seconds on ticket responses.

### Escalation scope

In this MVP, “automated escalation” means that the backend calculates SLA state on reads and the interface highlights urgent tickets and updates countdowns. There is no scheduled worker, external notification, escalation recipient, or automatic status transition. Add and document those separately if they become requirements.

## Demo data

First startup seeds the database only if it has no ticket rows. The reset endpoint reloads eight realistic records: one breached, two escalating soon, three on track, and two resolved with status history. All deadlines are computed relative to seed/reset time.

The fixtures are `KP-101` through `KP-108`: a breached Gachibowli chiller ticket; two near-deadline tickets at Madhapur and Kondapur; three on-track tickets across Open and In Progress; and two resolved tickets with full histories. A fresh/reset dataset reports `open_count: 6`, `breached_count: 1`, `escalating_count: 2`, and `resolved_count: 2`. Flask stores its fixtures in SQLite; the frontend also contains sample records for browser demo mode.

For local verification, run `GET http://localhost:5000/api/tickets`. To refresh deadlines, call `POST http://localhost:5000/api/reset-demo`; this deletes all existing tickets and logs, so use only a disposable demo database.

When `VITE_API_URL` is unset in a production build, the frontend uses these eight examples in browser demo mode. New tickets and edits are saved in that browser's local storage only; they do not reach Flask or appear for other users. Configure `VITE_API_URL` to use shared, persistent tickets.

## Current product boundaries

- Outlet tracking and operations views are intentionally unauthenticated in this MVP.
- CORS allows local frontend/backend development by default and can be restricted with `CORS_ORIGINS`; configure the exact Vercel frontend origins before cross-origin API use.
- For the Vercel target, the static frontend is hosted on Vercel and the Flask API remains on Render so SQLite data is stored on a persistent disk.
- The database is a single SQLite file with no migration framework. Back up `backend/kitchenpulse.db` before manual changes.
- Vendor assignment is recorded; no vendor notification or external dispatch integration is implemented.
