# QA and release checklist

## Phase 1 · Application QA

Use the isolated browser suite for repeatable checks. It creates a fresh SQLite database in the system temporary directory, seeds synthetic student, alumni, faculty and staff accounts, and starts local servers on ports 8009 and 5178. It never uses the configured Supabase database. Set `QA_PYTHON` to the Python executable for your virtual environment if `python` is unavailable on PATH.

From `backend`, install `requirements.txt` and run `python manage.py test --settings=config.test_settings`. From `frontend`, run `npm ci`, `npx playwright install chromium`, then `npm run test:e2e`. Screenshots and traces are written under `frontend/test-results` and the HTML report under `frontend/playwright-report`.

Browser coverage includes sign-in and protected routes, the latest-poster dialog, saving, mentorship, group discussions, event registration, moderation, preferences, responsive navigation, direct messages, profile editing, voting and reactions. The suite uses Chromium and checks desktop, tablet and mobile viewport behavior. It does not establish exhaustive visual, screen-reader or cross-browser coverage. Manually verify keyboard focus, screen readers, zoom, Safari and Firefox before release.

## Phase 2 · Security, accessibility and performance

The backend tests cover JWT authentication and refresh, inactive accounts, login throttling, private conversations, blocking, staff permissions, pending posters, image validation, hidden parent content, vote constraints and past events. Login attempts are limited per client address with `LOGIN_RATE_LIMIT` (default `10/min`). `TRUSTED_PROXY_COUNT` defaults to zero, which ignores forwarded addresses. Set it only after confirming the number of trusted proxies and that the edge sanitizes forwarded headers. Configure a shared Django cache before deploying multiple workers. The default local-memory cache limits each worker independently. DRF throttling is best effort and should be supplemented with edge rate limiting.

The UI uses labeled controls, semantic navigation, visible focus styles and a native poster dialog. Review contrast and keyboard interaction in both themes. Lists and dashboard requests can grow with data volume. Measure representative PostgreSQL query plans and response latency before launch, then introduce pagination with corresponding frontend support. No load test or independent penetration test has been completed.

Keep deployment secrets outside source control, require HTTPS and configure trusted hosts and CORS explicitly. Serve the API behind a trusted proxy with request-body limits. Review Django's deployment checks against the actual deployment settings and verify TLS, HSTS and backups with the hosting provider. The browser stores JWTs in session storage, so preventing script injection remains important. Logging out clears the local session; existing issued tokens remain valid until expiry.

## Phase 3 · Automated checks

GitHub Actions runs Django checks and tests against a disposable PostgreSQL service, verifies migration drift, runs frontend lint, unit tests and build, and runs the isolated Chromium suite. No staging or production credentials are needed. Browser failure reports are retained as workflow artifacts for seven days.

Run `python manage.py makemigrations --check --dry-run --settings=config.test_settings` in `backend`, and `npm run lint`, `npm test`, `npm run build` in `frontend`. The PostgreSQL CI job also exercises migrations against PostgreSQL. The CI service credentials are disposable test values.

Before release, confirm the GitHub workflow passes on the intended commit, run staging smoke tests against the deployed frontend and API, verify migrations and backups, and check monitoring and rollback procedures. Local SQLite browser results do not verify deployed infrastructure.
