# Deployment (Render)

The repository includes a Render Blueprint and a Docker image that deploy the Vite website and Flask API as one same-origin web service. The production database path is `/var/data/kitchenpulse.db` on a persistent disk; local development keeps using `backend/kitchenpulse.db`.

## Important before publishing

This MVP has no sign-in or role-based access control. Anyone who can reach the deployed site can submit tickets, and the API's status/vendor updates and demo-reset endpoint are not protected. Do not expose real outlet operations or data publicly until authentication, authorization, and protection for destructive demo reset have been implemented.

The SQLite database requires persistent storage. Render persistent disks are available only on paid web services; the Blueprint selects the `0.5c-512mb` plan and creates a 1 GB disk. Review Render's current pricing and confirm billing in your account before creating the service.

## Deploy from a Git repository

1. Push the `kitchenpulse` project to a Git provider account that is connected to Render. The project root (containing `render.yaml`) must be the repository root.
2. In Render, choose **New → Blueprint**, connect the repository, and select the branch containing `render.yaml`.
3. Review the `kitchenpulse` web service, Singapore region, paid plan, and persistent disk. Confirm these settings and billing before applying.
4. Wait for the Docker build and health check at `/api/health` to pass.
5. Open the Render `onrender.com` URL. The frontend and API are served from the same origin; no client-side API URL configuration is required.
6. Confirm the initial queue shows eight seeded demo tickets. Use **Reset demo data** only when deliberately restoring the demo fixtures.

The Render Blueprint uses automatic deploys from the connected branch. Review changes and run both test suites before pushing changes to that branch.

## What the deployment config does

- Builds the frontend using `npm ci` and `npm run build` in a Node build stage.
- Installs Flask, Flask-Cors, and Gunicorn in a Python runtime stage.
- Serves the built frontend through Flask and the API under `/api`.
- Uses same-origin `/api` requests in the production frontend bundle, avoiding a localhost API URL in deployed browsers.
- Binds Gunicorn to Render's `PORT`.
- Stores SQLite in `/var/data`, which Render mounts as persistent storage.
- Seeds only an empty database; subsequent deployments do not reset existing ticket data.

## Before production use

- Implement authentication and role-based authorization for operations users.
- Restrict `POST /api/reset-demo` to non-production environments or authenticated administrators.
- Review CORS, request limits, database backup/recovery, retention, and audit-log access.
- Consider managed PostgreSQL if the service needs concurrent writes, multiple application instances, or stronger database operations.
- Add a real notification worker if escalation must send messages; current SLA escalation is calculated state and UI indication only.

## Deployment prerequisites and limitation

Render can only create services from a connected repository or a configured image. Pushing this project to GitHub does not automatically create a Render service: a Render account must connect to the repository and an authorized user must review and apply the Blueprint, including its paid plan and persistent disk.
