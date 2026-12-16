# Change log

This log records meaningful product, API, data, and documentation changes. Add entries in reverse chronological order using `YYYY-MM-DD`; summarize outcomes rather than listing every file touched.

## 2026-12-16

### Added

- Built the KitchenPulse MVP: outlet ticket submission and lookup, operations dashboard and SLA-prioritized queue, vendor/status management, audit timeline, and demo reset.
- Added the Flask/SQLite API with backend-calculated priority and SLA deadlines, automatic audit entries, and eight relative-time demo tickets.
- Added repository guidance, the KitchenPulse operations skill, and feature, API, and development documentation.
- Prepared a single-origin Render/Docker deployment with persistent SQLite storage and deployment guidance; no provider account or Git remote is connected, so no hosted deployment has been created.

### Verified

- Backend API tests: 4 passing.
- Frontend production build: successful.
- Browser smoke check: dashboard, outlet submission (`KP-109`), audit drawer, and mobile-width viewport.
