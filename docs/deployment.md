# Deployment (Vercel frontend + Render API)

The recommended deployment hosts the Vite single-page app on Vercel and the Flask API on Render. The API stays on Render because this MVP uses SQLite and needs a persistent disk. The repository-root `vercel.json` builds the frontend located in `frontend/`, publishes `frontend/dist`, and routes SPA paths to `index.html`.

No public deployment URL is configured by this repository. An account owner must connect the Git repository to Vercel and Render and complete the provider-specific setup.

## Important before publishing

This MVP has no sign-in or role-based access control. Anyone who can reach the site can submit tickets, and API status/vendor updates and demo reset are not protected. Use demo data only until authentication, authorization, and protection for destructive demo reset are implemented.

SQLite requires persistent storage. The Render Blueprint selects a paid web service and mounts a persistent disk at `/var/data/kitchenpulse.db`; review current pricing before applying it. Do not put the SQLite database in a Vercel deployment or Function filesystem.

## Deploy the Flask API on Render

1. Connect the repository in Render and create a Blueprint from the repository-root `render.yaml`.
2. Review the service plan, Singapore region, persistent disk, and billing before applying the Blueprint.
3. Wait for the Docker build and health check at `/api/health` to pass.
4. In the Render service's environment settings, configure `CORS_ORIGINS` as a comma-separated allow-list of exact Vercel site origins. For example: `https://kitchenpulse.vercel.app`. Include a Vercel Preview origin only if that preview should be allowed to access the API; do not use `*`.
5. Record the API base URL, such as `https://<service>.onrender.com/api`.
6. Confirm `GET https://<service>.onrender.com/api/health` returns a healthy response.

The existing Render Blueprint builds and serves both frontend and API as a fallback all-in-one deployment. When using the Vercel frontend, use the Render URL for API calls; the additional Render-hosted frontend can be ignored.

## Deploy the frontend on Vercel

1. Import the same Git repository into Vercel.
2. Leave **Root Directory** at the repository root. The root `vercel.json` runs `npm ci --prefix frontend`, builds with `npm run build --prefix frontend`, and publishes `frontend/dist`.
3. Set `VITE_API_URL` in the Vercel Production environment to the Render API URL ending in `/api`. Set an appropriate API URL for Preview deployments as well. Vite variables are public browser-build values; never place secrets in them.
4. Deploy a Preview. Verify the home page, static assets, direct URL navigation/refresh, and API calls. Then deploy Production and add its exact domain to the Render `CORS_ORIGINS` allow-list.
5. Verify the Vercel site loads ticket data from Render and that ticket changes persist after the API service restarts.

If configuring Vercel with Root Directory set to `frontend` instead, the repository-root `vercel.json` will not apply. Use the `frontend/vercel.json` SPA fallback, Vite's `npm run build` command, and `dist` output directory in that setup.

The UI expects `/api/tickets` to return JSON containing `tickets` and the four summary counts. If the Vercel site appears briefly and then disappears, check the browser console and Network panel: a `200` response with `text/html` for `/api/tickets` means the frontend is calling the Vercel SPA instead of the API. Set `VITE_API_URL` to the actual backend URL ending in `/api`, then redeploy. The frontend now displays an API configuration error instead of crashing on that response.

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

Pushing the repository does not create or configure Vercel/Render services by itself. Provider accounts must connect the repository, set the documented environment variables, and apply the deployment settings. This project has not been given production service URLs or credentials, so no public deployment can be claimed until those steps are completed.
