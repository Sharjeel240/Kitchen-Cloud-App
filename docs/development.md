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

The API tests use a temporary database. Starting the app initializes `backend/kitchenpulse.db` and seeds it only when the ticket table is empty. The reset endpoint is the intended way to reload demo data.

## Code map

- `backend/app.py`: Flask routes, SQLite setup, seed data, input validation, priority/SLA computation, and audit persistence.
- `backend/test_app.py`: API behavior tests for ticket creation, queue ordering, updates, and demo reset.
- `frontend/src/App.jsx`: API client, navigation, outlet form and lookup, operations dashboard, ticket management drawer.
- `frontend/src/styles.css`: Tailwind directives, component styles, responsive breakpoints, and interaction states.
- `frontend/tailwind.config.js`: Tailwind content paths and theme configuration.
- `Dockerfile` and `render.yaml`: single-origin Render deployment with persistent SQLite storage.

## Documentation ownership

Use [agent.md](../agent.md) for contribution rules and [skill.md](../skill.md) for domain invariants. Update [features.md](features.md) for behavior changes, [api.md](api.md) for contract changes, and this document when setup or validation changes. Record meaningful changes in [log.md](../log.md).

## Common maintenance tasks

- **Add an outlet, equipment type, or status:** update backend allow-lists and policy logic, frontend selectors/previews, tests, and the relevant docs together.
- **Change an SLA:** update the backend rule, frontend preview, relative-time fixtures, focused tests, and feature/domain documentation. Backend computation remains authoritative.
- **Change ticket history behavior:** keep timestamps consistent, preserve creation history, and test that logs remain chronological.
- **Change the API contract:** update the endpoint implementation, request/response tests, `docs/api.md`, and any affected frontend call sites.
- **Reset local demo data:** use the operations UI or `POST /api/reset-demo`; do not manually delete a database that contains user data.
- **Deploy a release:** follow [deployment.md](deployment.md); confirm the paid persistent-disk requirement before creating hosted resources.
