# Deployment (Vercel frontend + Render API)

The recommended deployment hosts the Vite single-page app on Vercel and the Flask API on Render. The API stays on Render because this MVP uses SQLite and needs a persistent disk. The repository-root `vercel.json` builds the frontend located in `frontend/`, publishes `frontend/dist`, and routes SPA paths to `index.html`.

The Vercel frontend is available at `https://kitchen-cloud-app.vercel.app/`. The API hostname is assigned by Render when its Blueprint is created; copy that actual hostname into Vercel's `VITE_API_URL`. An account owner must connect the repository and apply the provider settings.

## Important before publishing

This MVP has no sign-in or role-based access control. Anyone who can reach the site can submit tickets, and API status/vendor updates and demo reset are not protected. Use demo data only until authentication, authorization, and protection for destructive demo reset are implemented.

SQLite requires persistent storage. The Render Blueprint selects a paid web service and mounts a persistent disk at `/var/data/kitchenpulse.db`; review current pricing before applying it. Do not put the SQLite database in a Vercel deployment or Function filesystem.

## Required environment variables

| Host | Variable | Value |
| --- | --- | --- |
| Render (Flask API) | `KITCHENPULSE_DB_PATH` | `/var/data/kitchenpulse.db` — must remain under the mounted persistent disk. Already set in `render.yaml`. |
| Render (Flask API) | `CORS_ORIGINS` | `https://kitchen-cloud-app.vercel.app` — exact Vercel production origin. Already set in `render.yaml`; add approved preview origins as comma-separated values if needed. |
| Vercel (frontend build) | `VITE_API_URL` | `https://YOUR-RENDER-SERVICE.onrender.com/api` — replace `YOUR-RENDER-SERVICE` with the actual Render service hostname. Keep `/api` at the end with no trailing slash. Set for Production and any Preview environment that should use the API. |

`PORT` is provided by Render and should not be set manually. `frontend/.env.example` shows the Vite variable's shape. `VITE_API_URL` is embedded in the public frontend build, so it must contain only the API base URL and no credentials.

If `VITE_API_URL` is missing, the frontend opens with sample tickets in browser demo mode instead of failing to load. That mode stores edits in the current browser only; it does not connect to Flask or share data with other users. Set the variable to use the persistent API.

## Deploy the Flask API on Render

1. Connect the repository in Render and create a Blueprint from the repository-root `render.yaml`.
2. Review the service plan, Singapore region, persistent disk, and billing before applying the Blueprint.
3. Wait for the Docker build and health check at `/api/health` to pass.
4. Confirm Render has `KITCHENPULSE_DB_PATH=/var/data/kitchenpulse.db` and `CORS_ORIGINS=https://kitchen-cloud-app.vercel.app`. Both are declared in `render.yaml`. Add approved Preview origins as comma-separated exact origins; do not use `*`.
5. Record the API base URL, such as `https://<service>.onrender.com/api`.
6. Confirm `GET https://<service>.onrender.com/api/health` returns a healthy response.

The existing Render Blueprint builds and serves both frontend and API as a fallback all-in-one deployment. When using the Vercel frontend, use the Render URL for API calls; the additional Render-hosted frontend can be ignored.

## Deploy the frontend on Vercel

1. Import the same Git repository into Vercel.
2. Leave **Root Directory** at the repository root. The root `vercel.json` runs `npm ci --prefix frontend`, builds with `npm run build --prefix frontend`, and publishes `frontend/dist`.
3. Replace `YOUR-RENDER-SERVICE` with the actual Render hostname and add `VITE_API_URL=https://YOUR-RENDER-SERVICE.onrender.com/api` to Vercel's Production environment variables. Do not include a trailing slash. Set the same variable for each Preview environment that should connect to that API. Vite variables are public browser-build values; never place secrets in them.
4. Deploy a Preview. Verify the home page, static assets, direct URL navigation/refresh, and API calls. Then deploy Production and add its exact domain to the Render `CORS_ORIGINS` allow-list.
5. Verify the Vercel site loads ticket data from Render and that ticket changes persist after the API service restarts.

If configuring Vercel with Root Directory set to `frontend` instead, the repository-root `vercel.json` will not apply. Use the `frontend/vercel.json` SPA fallback, Vite's `npm run build` command, and `dist` output directory in that setup.

With `VITE_API_URL` set, the UI requests `${VITE_API_URL}/tickets`; the API client trims trailing slashes from the base and leading slashes from route paths, producing exactly `https://YOUR-RENDER-SERVICE.onrender.com/api/tickets`. It never falls back to the Vercel site's relative `/api` path. Verify the actual Render URL returns JSON before building/deploying the Vercel frontend. If the variable is unset, only the browser demo mode is used.

### Troubleshooting Vercel `NOT_FOUND`

- Check the Vercel deployment uses a commit that includes the root `vercel.json`.
- Confirm Vercel Root Directory is the repository root, not `backend`.
- In the build log, verify Vite completed successfully and generated `frontend/dist/index.html`.
- Remove conflicting dashboard build/output overrides and redeploy after correcting settings.

## Release checks

- Run backend tests and the frontend production build using [the testing skill](../.agents/skills/kitchenpulse-testing/SKILL.md).
- Use the [Vercel deployment skill](../.agents/skills/kitchenpulse-vercel-deploy/SKILL.md) for deployment configuration and verification.
- Test API access from the exact Vercel origin and confirm an unapproved origin is rejected by CORS.
- Confirm seeded demo data appears and persists across an API restart; use **Reset demo data** only with disposable data.
- Restrict `POST /api/reset-demo` before public use; review backups, retention, request limits, audit-log access, and authorization.
- Current SLA escalation is calculated and displayed by the application; no external notification worker is configured.

## Deployment prerequisites and limitation

Pushing the repository does not create or configure Vercel/Render services by itself. The Vercel frontend can show and edit browser-only sample data without an API, but the Render service must be deployed and its actual API URL entered as Vercel's `VITE_API_URL` for tickets to persist and be shared across users. Provider accounts must apply the documented settings; this repository does not contain provider credentials.
