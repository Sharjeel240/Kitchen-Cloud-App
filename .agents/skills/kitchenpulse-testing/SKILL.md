---
name: kitchenpulse-testing
description: Use when validating KitchenPulse API behavior, frontend builds, local startup, or deployment readiness.
---

# Test KitchenPulse

Use this skill before releases or when changing API, ticket, SLA, audit, or frontend behavior. For product-rule context, also read the [`kitchenpulse-operations` skill](../kitchenpulse-operations/SKILL.md) and repository [`skill.md`](../../../skill.md).

## Requirements and setup

- Python 3.9+
- Node.js 18+ and npm
- Backend dependencies from `backend/requirements.txt`
- Frontend dependencies from `frontend/package-lock.json`

From the project root in Windows PowerShell, install dependencies once:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
cd ..\frontend
npm ci
```

## Automated checks

Run the API and database tests from `backend`:

```powershell
cd backend
python -m unittest -v
```

Run the production frontend build from `frontend`:

```powershell
cd frontend
npm run build
```

Backend tests use temporary SQLite databases. Importing `backend.app` alone must not initialize or seed the developer's database; `backend.wsgi` initializes the database for the Gunicorn deployment entry point.

## Demo fixtures

A fresh local database receives eight sample tickets. With Flask running, refresh their relative SLA deadlines and verify the API response:

```powershell
Invoke-RestMethod -Method Post -Uri "http://localhost:5000/api/reset-demo"
$demo = Invoke-RestMethod -Uri "http://localhost:5000/api/tickets"
$demo.tickets.Count
$demo.summary
```

Expect 8 tickets, 6 non-resolved, 1 breached, 2 escalating, and 2 resolved. Reset deletes every ticket and audit log in that database; only use it with disposable demo data. The fixtures live in Flask/SQLite, not in the Vercel bundle.

## Local end-to-end smoke check

Start the backend from one terminal:

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python app.py
```

Start the frontend from a second terminal:

```powershell
cd frontend
npm run dev
```

Check `http://localhost:5173` in a browser and verify:

1. The operations queue loads tickets and summary counts.
2. The outlet portal shows ticket lookup and the maintenance form.
3. Selecting equipment shows the expected priority/SLA preview.
4. The Manage drawer loads the ticket's audit history.
5. At a narrow viewport, navigation and forms remain usable; the queue can scroll horizontally.

The backend runs at `http://127.0.0.1:5000`; Vite proxies no API routes, so the browser uses the configured local API URL. When a production build has no `VITE_API_URL`, it uses a browser-only copy of the demo fixtures; create, update, and reset a ticket to check that demo mode works, and confirm the page labels the data as browser-only. For shared data, set `VITE_API_URL` to the Flask API and follow `.agents/skills/kitchenpulse-vercel-deploy/SKILL.md` to verify the API URL and the backend's exact `CORS_ORIGINS`.

## Runtime API checklist

| Method and path | Purpose | Needed for |
| --- | --- | --- |
| `GET /api/health` | Health check; expects `{"status":"ok"}` | Deployment/smoke check |
| `GET /api/tickets` | Initial data, filters, counts, and periodic refresh | Dashboard and track list |
| `POST /api/tickets` | Create outlet maintenance request | Ticket submission |
| `PATCH /api/tickets/:id` | Update status/vendor/note | Manage drawer save |
| `GET /api/tickets/:id/logs` | Read chronological audit entries | Manage drawer timeline |
| `POST /api/reset-demo` | Destructively recreate demo fixtures | Demo reset control only |

The site requires the backend to load its ticket views. The health endpoint is for monitoring, not a frontend dependency. Do not use the reset endpoint against real or shared data.

## Related skills

- **`kitchenpulse-operations`**: use when changing ticket lifecycle, SLA calculations, dispatch, audit rules, or demo data.
- **`kitchenpulse-testing`**: use for the checks and test-data safety rules in this document.
- **`kitchenpulse-vercel-deploy`**: use for Vercel project settings, SPA routing, and cross-origin API setup.
- General code-review skills are optional and are not required to run the test suite.

## Release checklist

- Backend unit tests pass.
- Frontend production build passes.
- The runtime API endpoints required by the changed flow have been exercised.
- Documentation and changelog entries reflect changed behavior.
- No local database, `.env`, virtual environment, or build output is staged for commit.
