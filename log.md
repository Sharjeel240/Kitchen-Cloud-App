# Change log

This log records meaningful product, API, data, and documentation changes. Add entries in reverse chronological order using `YYYY-MM-DD`; summarize outcomes rather than listing every file touched.

## 2026-12-16

### Added

- Built the KitchenPulse MVP: outlet ticket submission and lookup, operations dashboard and SLA-prioritized queue, vendor/status management, audit timeline, and demo reset.
- Added the Flask/SQLite API with backend-calculated priority and SLA deadlines, automatic audit entries, and eight relative-time demo tickets.
- Added repository guidance, the KitchenPulse operations skill, and feature, API, and development documentation.
- Prepared a single-origin Render/Docker deployment with persistent SQLite storage and documented the Vercel frontend/Render API target; public services still require provider account setup.
- Added a dedicated application-testing skill, documented the frontend's required API calls, and separated WSGI database initialization from test imports.
- Added Vercel deployment guidance and SPA routing for a Vercel frontend connected to the persistent Render API.
- Fixed the Vercel root `NOT_FOUND` deployment path by adding repository-root build/output settings for the nested Vite app and documenting the correct project root.
- Fixed the live-site flash/crash caused by Vercel returning the SPA HTML for `/api/tickets`; invalid or non-JSON API responses now surface an actionable error instead of clearing the dashboard.
- Configured the Render Blueprint's persistent SQLite path and Vercel production CORS origin, documented the exact host variables, and made production frontend builds require an explicit HTTPS `VITE_API_URL`.
- Normalized API base/path joining and replaced the operations-page red error banner with a compact non-red status note while preserving the diagnostic.
- Documented the seeded demo ticket set and added repeatable local commands to load, inspect, and safely reset sample data.
- Simplified outlet-portal copy and removed claims about secure routing and notifications that the MVP does not provide.
- Added browser-only sample tickets and local demo actions for deployments without `VITE_API_URL`; the UI labels that data as local and non-shared.

### Verified

- Backend API tests: 6 passing.
- Frontend production build: successful.
- Root Vercel build/output configuration parsed successfully and `frontend/dist/index.html` was generated.
- Reproduced the deployed API misrouting: `/api/tickets` returned `200 text/html`; frontend production build and backend tests passed after adding guarded response validation.
- Verified the public Vercel frontend stays rendered with the API URL unset; it now reports the missing `VITE_API_URL` rather than calling the SPA route and crashing.
- Browser smoke check: dashboard, outlet submission (`KP-109`), audit drawer, and mobile-width viewport.
