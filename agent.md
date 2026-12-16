# Agent and contributor guide

This file is the working agreement for people and coding agents changing KitchenPulse. Start with this guide, then read the domain-specific [skill](./skill.md) and the relevant [feature](./docs/features.md) or [API](./docs/api.md) documentation before changing behavior.

## Project map

| Area | Source of truth |
| --- | --- |
| REST API, persistence, SLA rules, and demo fixtures | `backend/app.py` |
| Backend behavior tests | `backend/test_app.py` |
| Outlet and operations interfaces | `frontend/src/App.jsx` |
| Shared visual system and responsive rules | `frontend/src/styles.css` |
| Container and hosted deployment configuration | `Dockerfile`, `render.yaml` |
| Vercel build and SPA routing | `vercel.json`, `frontend/vercel.json` |
| Feature descriptions | `docs/features.md` |
| API contract | `docs/api.md` |
| Local development and verification | `docs/development.md` |
| Domain rules and change procedure | `skill.md` |
| Application testing procedure | `.agents/skills/kitchenpulse-testing/SKILL.md` |
| Project change history | `log.md` |

## Product invariants

- The backend is authoritative for ticket priority, SLA deadlines, and SLA state. Never accept user-supplied priority or deadline values as authoritative.
- Keep ticket ID formatting (`KP-<id>`), status/category/outlet options, and the SLA thresholds consistent across the API, interface, tests, and docs.
- Every ticket starts `Open` and receives an initial audit record. State, vendor, and note changes must remain inspectable in chronological history.
- Demo deadlines are relative to the time demo data is generated; do not replace them with fixed dates.
- SLA urgency order is breached, escalating soon, on track (earliest deadline first), then resolved.
- `POST /api/reset-demo` is destructive to the local ticket data. Keep it explicitly named as a demo reset and never call it against a production database.

## Implementation workflow

1. Read the affected implementation and its tests before editing.
2. Keep changes focused and preserve the two-table SQLite data model unless a requested feature requires a documented migration.
3. Follow `.agents/skills/kitchenpulse-testing/SKILL.md`; validate backend changes with `cd backend; .\.venv\Scripts\python.exe -m unittest -v` (or `python -m unittest -v` in an activated environment).
4. Validate frontend changes with `cd frontend; npm run build`.
5. For UI behavior, verify both the desktop operations queue and the mobile layout; for API behavior, test validation, side effects, and audit history.
6. Never commit generated databases, virtual environments, `node_modules`, or build output.

## Documentation maintenance

Update documentation in the same change as behavior:

- User-visible workflow or SLA rule: update `docs/features.md` and `skill.md`.
- Endpoint, validation, or response contract: update `docs/api.md`.
- Setup, tooling, or test-command change: update `docs/development.md` and the quick-start in `README.md`.
- Test workflow or test coverage change: update the KitchenPulse testing skill and the verification section in `docs/development.md`.
- Deployment or hosting change: update `docs/deployment.md`, `Dockerfile`/`render.yaml`, and the change log.
- Vercel hosting change: update `.agents/skills/kitchenpulse-vercel-deploy/SKILL.md`, the applicable `vercel.json`, and `docs/deployment.md`.
- Meaningful project change: add a dated entry to `log.md`.
- New invariant or recurring implementation guidance: update this file.

Keep the README concise and link to the maintained detailed documents instead of copying whole sections into it. If implementation and documentation disagree, verify the code and tests, then update the docs to match the intended behavior.
