---
name: kitchenpulse-vercel-deploy
description: Use when preparing, deploying, or debugging the KitchenPulse Vercel frontend and its Flask API connection.
---

# Deploy KitchenPulse with Vercel

The supported target architecture is a Vercel-hosted Vite frontend calling the existing Flask API on Render. Keeping the API on Render preserves the persistent SQLite disk; do not move the SQLite file into a Vercel Function.

## Platform constraints

- Vercel supports Vite static sites and Python WSGI frameworks such as Flask, but serverless function filesystems are not the durable database store for this app.
- The frontend and API use different origins. Configure the Vite build variable `VITE_API_URL` with the full Render API URL ending in `/api`, and configure the backend `CORS_ORIGINS` with the exact production Vercel origin.
- Render's `KITCHENPULSE_DB_PATH` must point inside its persistent disk mount (`/var/data/kitchenpulse.db` in the Blueprint).
- Preview deployments have separate origins. Add only the preview origins that should be trusted; do not set a wildcard CORS origin.
- The current operations APIs have no authentication. Do not publish real outlet data or enable public ticket mutations until authentication and authorization have been implemented.
- The root `vercel.json` builds the Vite app from `frontend`, publishes `frontend/dist`, and provides the SPA fallback so direct navigation and refresh resolve to `index.html`.

## Vercel frontend setup

1. Import the Git repository into Vercel and leave **Root Directory** at the repository root so its `vercel.json` is used.
2. The root configuration installs frontend dependencies, runs the Vite production build, and publishes `frontend/dist`. Do not override the output directory with the repository root.
3. Set `VITE_API_URL` to `https://<actual-render-service-host>.onrender.com/api` for Production and to the appropriate API URL for each Preview environment.
4. Deploy a Preview, verify direct SPA routes and assets load, and inspect browser network requests for `/api/tickets`.
5. Promote to Production only after the backend CORS origin includes the production Vercel domain.

Verify that `/api/tickets` returns JSON with `tickets` and `summary`, not the Vercel HTML app shell. A successful `200 text/html` response is still a misconfiguration; set `VITE_API_URL` to the real backend URL ending in `/api`. The frontend reports this failure without crashing.

If the Vercel project is intentionally configured with **Root Directory** set to `frontend`, Vercel will use `frontend/vercel.json` instead; select Vite with `npm run build` and output directory `dist`.

### Fixing a Vercel `NOT_FOUND` deployment

1. Confirm the deployment was built from a commit containing the repository-root `vercel.json`.
2. In Vercel **Settings → Build and Deployment**, confirm the Root Directory is the repository root (not `backend` or another folder).
3. Check the latest deployment build log for a successful frontend build and confirm `frontend/dist/index.html` was generated.
4. Redeploy that commit. If deployment is still 404, remove dashboard overrides for the build command/output directory and inspect the deployment's output files.

## Render API setup

1. Deploy the Flask API with the repository's `render.yaml` and persistent disk, or use an existing Render API service with the same durable SQLite configuration.
2. Confirm `CORS_ORIGINS` includes `https://kitchen-cloud-app.vercel.app`; it is configured in `render.yaml`. Add only exact approved Preview origins, comma-separated.
3. Verify `GET /api/health`, `GET /api/tickets`, create, patch, audit-log, and reset-demo routes against the API host. Treat reset-demo as destructive and use demo data only.
4. Keep the actual Render `/api` base URL in `VITE_API_URL`; never store secrets in `VITE_*` variables because they are embedded in public browser bundles.

## Checks

- Run `.agents/skills/kitchenpulse-testing/SKILL.md` before deployment.
- Build from `frontend` with `npm ci` and `npm run build`.
- Or validate the same root-level build Vercel runs: `npm ci --prefix frontend` followed by `npm run build --prefix frontend`.
- Check Vercel preview and production deployments in a browser, including mobile layout.
- Confirm CORS works for the exact frontend origin and fails for an unapproved origin.
- Confirm ticket data survives an API service restart; SQLite must remain on Render's persistent disk.
- Update `docs/deployment.md`, `README.md`, and `log.md` when platform setup or URLs change.

## Related project skills

- `kitchenpulse-testing`: backend tests, Vite builds, API smoke tests, and UI verification.
- `kitchenpulse-operations`: business rules for SLA, ticket status, dispatch, and audit history.
