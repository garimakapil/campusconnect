# Production readiness

This checklist prepares a separate production release. It does not provision resources or modify a database.

## Before connecting

1. Identify the intended production Supabase project and confirm its identity independently of staging. Confirm backup availability and record the project reference privately.
2. Provision the Django API on a Python-capable host with `CAMPUSCONNECT_ENV=production`, a unique Django secret, production-only PostgreSQL credentials, SSL required, exact allowed hosts and the HTTPS frontend origin. Store secrets in the host's secret manager.
3. Configure a production SMTP provider and verified sender for opportunity reminders. Keep reminder scheduling disabled until delivery is verified.
4. Configure the frontend with `VITE_API_BASE_URL` ending in `/api/v1`. Build and publish it only after the API is ready. Configure SPA fallback to `index.html`.
5. Verify HTTPS and proxy behavior. Set `SECURE_HSTS_SECONDS` to a short interval only after confirming HTTPS works. Review longer durations separately. Subdomain inclusion and browser preload remain disabled until the domain owner verifies their impact.

## Database and release gate

1. Confirm the target database identity and backup before running commands. Use the production host's environment, keeping connection strings out of logs.
2. Run `python manage.py check --deploy` and review warnings. Run `python manage.py migrate --plan` and review migrations, especially data changes.
3. Obtain release approval for the reviewed target and plan, then run `python manage.py migrate --noinput`. Never run staging seed commands in production.
4. Run `python manage.py migrate --check`, check `/api/v1/ready/`, and verify an authorized production account. Provision accounts through an approved process because the API currently has no public registration endpoint.
5. Verify frontend login, CORS, profile editing, messages and moderation using authorized accounts. Record the commit, backup reference, results and rollback point without secrets.

If checks fail, stop the rollout. Review schema compatibility before reverting application code. Do not reverse migrations without a reviewed recovery plan.
