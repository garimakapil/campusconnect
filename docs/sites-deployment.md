# ChatGPT Sites deployment preparation

CampusConnect needs a publicly reachable Django API and a PostgreSQL database. Sites can host the Vite frontend. Its Cloudflare runtime cannot run the Django/Gunicorn process or connect directly to PostgreSQL over raw TCP. Keep database credentials and the Django secret on the API host.

## Environments

Use the existing isolated staging database for a staging API during preview. Create a separate production database for a live release. Django users and password hashes belong to the database where they were created. The development account will not automatically appear in staging or production.

## Preflight

1. Deploy the Django API to a host capable of running Python and reaching the intended Supabase PostgreSQL project. Verify its migrations and run `manage.py check` in that environment.
2. Set `ALLOWED_HOSTS` to the API hostname and `FRONTEND_HOST` or `CORS_ALLOWED_ORIGINS` to the exact Sites origin. Use HTTPS. Keep all database credentials and `DJANGO_SECRET_KEY` in the API host's secret store.
3. Set `VITE_API_BASE_URL` to the public API URL ending in `/api/v1` and `SITES_ORIGIN` to the exact Sites origin. These values are public URLs only.
4. From `frontend`, run `npm run check:sites`. It verifies the CampusConnect health response, database readiness and the browser's CORS preflight without sending credentials.
5. Build with the same `VITE_API_BASE_URL` using `npm run build`. Configure the Sites frontend to serve the built `dist` assets with SPA fallback to `index.html` for application routes.
6. Verify login using a Django account in the target database, dashboard navigation, saved items, messaging and moderation with appropriate test roles. Check browser network and console errors.

## Release and recovery

Record the frontend and API commit, migration status, backup reference and smoke-test results. Keep staging available for future testing. Roll back to a compatible previous application version if checks fail. Review database migration compatibility before attempting any database rollback.

The repository's `render.yaml` is an optional staging configuration. It does not deploy anything by itself. A Sites frontend alone cannot replace the API service.
