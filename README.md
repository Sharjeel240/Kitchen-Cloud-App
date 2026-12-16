# KitchenPulse

*Kitchen-Cloud-App maintenance portal.*

KitchenPulse is a responsive maintenance portal for multi-outlet kitchens. It includes a public outlet ticketing view, a live SLA-prioritized operations queue, vendor dispatch, and a timestamped ticket audit trail.

## Requirements

- Python 3.9+
- Node.js 18+

## Start the backend

```powershell
cd kitchenpulse\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python app.py
```

The API starts at `http://localhost:5000`. The SQLite database is created at `backend\kitchenpulse.db` and seeded on first startup.

## Start the frontend

In another terminal:

```powershell
cd kitchenpulse\frontend
npm install
npm run dev
```

Open `http://localhost:5173`. To point the frontend at another API, set `VITE_API_URL` before starting Vite (the value should end in `/api`).

## Public deployment

The app is prepared for Render in [`render.yaml`](render.yaml), but it does not yet have a public deployment URL. Follow the [deployment guide](docs/deployment.md) to connect this repository to Render and create the service. Render's persistent SQLite disk requires a paid service plan.

This MVP has no authentication. Do not use real operational data or expose the admin actions publicly until access controls are implemented.

## API

- `GET /api/tickets?status=&outlet=` — filtered tickets and overall summary counts
- `POST /api/tickets` — create a ticket with backend-calculated priority and SLA
- `PATCH /api/tickets/:id` — update status, vendor assignment, and/or note
- `GET /api/tickets/:id/logs` — chronological audit trail
- `POST /api/reset-demo` — reload eight relative-time demo tickets
- `GET /api/health` — health check

## Project documentation

- [Feature guide](docs/features.md) — portals, SLA rules, audit history, and current MVP boundaries
- [API reference](docs/api.md) — endpoint contracts, validation, and response fields
- [Development guide](docs/development.md) — setup, tests, and maintenance procedures
- [Deployment guide](docs/deployment.md) — Render setup, persistent SQLite storage, and release checklist
- [Contributor and agent guide](agent.md) — project invariants and documentation upkeep
- [KitchenPulse operations skill](skill.md) — domain rules for future feature work
- [Change log](log.md) — dated record of meaningful project changes
