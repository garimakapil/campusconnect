# Phase 4 · Staging release readiness

This runbook covers the existing Render staging Blueprint and isolated Supabase PostgreSQL project. A release operator must verify the target and approve deployment in the hosting accounts.

## Before deployment

1. Choose the exact commit and confirm the GitHub CI workflow passed for it, including PostgreSQL and browser jobs.
2. Confirm the Render services use `CAMPUSCONNECT_ENV=staging`, the separate staging Supabase project reference and credentials, the expected frontend origin, and a unique Django secret. Keep credentials in the hosting secret store.
3. Confirm a current database backup and identify the previous healthy application commit. Review `python manage.py migrate --plan` in the staging API environment. Review any data migrations and compatibility with the previous application version.
4. Verify the staging API and frontend hostnames and TLS. Configure trusted proxy settings and shared rate-limit storage as appropriate for the hosting topology.

## Deploy and verify

1. Deploy the API and frontend using the staging Blueprint. Its API start command applies migrations before starting Gunicorn. Check deployment logs for failures.
2. Request `/api/v1/health/` for process liveness and `/api/v1/ready/` for database connectivity. Readiness returns HTTP 503 when the database is unavailable. It does not verify migration state or application workflows.
3. In the staging API shell, run `python manage.py check` and `python manage.py migrate --check`. Confirm the expected migration history.
4. Sign in with a fictional staging account. Verify dashboard loading, profile access, opportunity poster display and dismissal, saving, messaging between accepted test connections, and moderation with an authorized staging staff account if available.
5. Check desktop and mobile layouts. Review API errors, request latency, database connection usage and frontend console errors. Record the commit, time, results and any exceptions.

## Recovery

1. Stop the rollout if readiness or smoke checks fail. Inspect sanitized service logs and identify the failing layer.
2. Roll back the application to the previous healthy commit when its schema is compatible. Review migration reversibility and backups before any database rollback. Do not run destructive migration commands without a reviewed recovery plan.
3. Recheck readiness, migration state and the affected workflows. Record the incident and follow-up work.

## Release record

Record the commit SHA, environment, operator, deployment time, CI link, readiness result, smoke-test results, backup reference and rollback decision. Never record passwords, tokens or connection strings.
