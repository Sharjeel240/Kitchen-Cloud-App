# Development and maintenance

## Requirements

- Python 3.9 or newer
- Node.js 18 or newer and npm

## Run locally (Windows PowerShell)

From the project directory:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python app.py
```

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. The API listens on `http://127.0.0.1:5000`. Override the frontend API base URL with `VITE_API_URL`; the value should end with `/api`.

## Verify changes

Run the backend tests from `backend`:

```powershell
python -m unittest -v
```

Build the frontend from `frontend`:

```powershell
npm run build
```

The API tests use isolated temporary databases and do not reset local demo data. Starting the app initializes `backend/kitchenpulse.db` and seeds it only when the ticket table is empty. The reset endpoint is the intended way to reload demo data. See the [KitchenPulse testing skill](../.agents/skills/kitchenpulse-testing/SKILL.md) for the full smoke-check procedure.

## APIs required by the application

The React UI expects the Flask API at `http://localhost:5000/api` in development (or same-origin `/api` in the production bundle):

| Method and path | Used for | Required to load the website? |
| --- | --- | --- |
| `GET /api/tickets` | Load, filter, and refresh the operations queue and ticket lookup | Yes |
| `POST /api/tickets` | Submit a new outlet maintenance request | Ticket submission only |
| `PATCH /api/tickets/:id` | Save status, vendor assignment, and notes | Operations updates only |
| `GET /api/tickets/:id/logs` | Load the selected ticket's audit timeline | Ticket drawer only |
| `POST /api/reset-demo` | Restore the eight demo fixtures from the Reset Demo Data control | Demo reset only |
| `GET /api/health` | Deployment health check and manual API smoke check | No; deployment monitoring |

Start the backend before opening the frontend. A normal app startup creates the database and seeds it if empty; manually calling the reset endpoint is not required.

## Code map

- `backend/app.py`: Flask routes, SQLite setup, seed data, input validation, priority/SLA computation, and audit persistence.
- `backend/wsgi.py`: production WSGI entry point; initializes the database before Gunicorn serves requests.
- `backend/test_app.py`: API behavior tests for ticket creation, queue ordering, updates, and demo reset.
- `frontend/src/App.jsx`: API client, navigation, outlet form and lookup, operations dashboard, ticket management drawer.
- `frontend/src/styles.css`: Tailwind directives, component styles, responsive breakpoints, and interaction states.
- `frontend/tailwind.config.js`: Tailwind content paths and theme configuration.
- `vercel.json`: Vercel repository-root build/output configuration and SPA rewrites.
- `frontend/vercel.json`: alternative Vercel configuration when the project root is set to `frontend`.
- `Dockerfile` and `render.yaml`: optional all-in-one Render deployment with persistent SQLite storage.

## Documentation ownership

Use [agent.md](../agent.md) for contribution rules and [skill.md](../skill.md) for domain invariants. Use the [Vercel deployment skill](../.agents/skills/kitchenpulse-vercel-deploy/SKILL.md) for hosted frontend setup. Update [features.md](features.md) for behavior changes, [api.md](api.md) for contract changes, and this document when setup or validation changes. Record meaningful changes in [log.md](../log.md).

## Common maintenance tasks

- **Add an outlet, equipment type, or status:** update backend allow-lists and policy logic, frontend selectors/previews, tests, and the relevant docs together.
- **Change an SLA:** update the backend rule, frontend preview, relative-time fixtures, focused tests, and feature/domain documentation. Backend computation remains authoritative.
- **Change ticket history behavior:** keep timestamps consistent, preserve creation history, and test that logs remain chronological.
- **Change the API contract:** update the endpoint implementation, request/response tests, `docs/api.md`, and any affected frontend call sites.
- **Reset local demo data:** use the operations UI or `POST /api/reset-demo`; do not manually delete a database that contains user data.
- **Deploy a release:** follow [deployment.md](deployment.md); confirm the paid persistent-disk requirement before creating hosted resources.
