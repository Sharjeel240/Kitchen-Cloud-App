# KitchenPulse

*Kitchen-Cloud-App maintenance portal.*

KitchenPulse is a responsive maintenance portal for multi-outlet kitchens. It includes a public outlet ticketing view, a live SLA-prioritized operations queue, vendor dispatch, and a timestamped ticket audit trail.

## Requirements

- Python 3.9+
- Node.js 18+

## Start the backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python app.py
```

The API starts at `http://localhost:5000`. The SQLite database at `backend\kitchenpulse.db` gets eight demo tickets on first startup if it has no tickets.

## Sample data for testing

The demo set covers one breached ticket, two nearing their SLA, three on-track tickets, and two resolved tickets with audit history. After starting the backend, inspect it with:

```powershell
$demo = Invoke-RestMethod -Uri "http://localhost:5000/api/tickets"
$demo.tickets.Count
$demo.summary
```

To restore the eight fixtures with fresh, relative SLA deadlines:

```powershell
Invoke-RestMethod -Method Post -Uri "http://localhost:5000/api/reset-demo"
```

Reset deletes all tickets and logs in that database. Use it only with local or disposable demo data. With `VITE_API_URL` configured, the Vercel frontend reads shared tickets from Flask.

If a production build has no `VITE_API_URL`, the site opens in browser demo mode with the same eight sample tickets. Ticket changes stay in that browser's local storage and are not sent to Flask or shared with other users. This mode is for trying the interface; set the real Flask API URL to use shared, persistent data.

## Start the frontend

In another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. To point the frontend at another API, set `VITE_API_URL` before starting Vite (the value should end in `/api`).

## Public deployment

The frontend is live at [kitchen-cloud-app.vercel.app](https://kitchen-cloud-app.vercel.app/). The Flask API must be connected on Render so ticket data remains on persistent SQLite storage. Follow the [deployment guide](docs/deployment.md) and [Vercel deployment skill](.agents/skills/kitchenpulse-vercel-deploy/SKILL.md) to configure both services.

The Render SQLite disk requires a paid service plan. This MVP has no authentication; do not use real operational data or expose admin actions publicly until access controls are implemented.
For deployment, set Flask host variables `KITCHENPULSE_DB_PATH=/var/data/kitchenpulse.db` and `CORS_ORIGINS=https://kitchen-cloud-app.vercel.app`; set Vercel `VITE_API_URL` to the actual Flask host URL ending in `/api`. See the [environment variable table](docs/deployment.md#required-environment-variables).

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
- [Deployment guide](docs/deployment.md) — Vercel frontend, Render API, persistent SQLite storage, and release checklist
- [Contributor and agent guide](agent.md) — project invariants and documentation upkeep
- [KitchenPulse operations skill](skill.md) — domain rules for future feature work
- [KitchenPulse testing skill](.agents/skills/kitchenpulse-testing/SKILL.md) — test and smoke-check procedures
- [Vercel deployment skill](.agents/skills/kitchenpulse-vercel-deploy/SKILL.md) — deploy the Vite site and connect the API safely
- [Change log](log.md) — dated record of meaningful project changes
