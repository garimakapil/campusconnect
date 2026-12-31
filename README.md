# CampusConnect staging

CampusConnect uses a React/Vite single-page frontend and a Django REST Framework API with JWT authentication. PostgreSQL is the application database. Supabase is used here as a managed PostgreSQL host; the app does not use Supabase Auth, Storage, or Realtime. The frontend and API remain separate services.

This repository contains staging configuration and a repeatable fictional-data fixture. It does not create a Supabase project or deploy services by itself. Those steps require your Supabase and Render accounts.

## Environment separation

Set `CAMPUSCONNECT_ENV` to `development`, `staging`, or `production`. Django loads `backend/.env.<environment>`. Only development has a compatibility fallback to `backend/.env`; staging and production never load that file. The environment files are ignored by Git. Copy an example file and keep its real values private.

Staging settings require a distinct Django secret, a Supabase project reference present in the database host or username, a different database host/password/secret from `backend/.env`, explicit allowed hosts, and a frontend origin. The `seed_staging_data` command refuses to run unless those staging checks pass and the database is PostgreSQL. Never point staging settings at production.

Example templates are in `backend/.env.*.example` and `frontend/.env.*.example`. Do not put database credentials in frontend environment files: Vite variables are public in the built JavaScript.

## Create the hosted staging services

1. In the Supabase dashboard, create a separate project named `campusconnect-staging` in your own organization. Choose its region and database password there. Keep the project reference and password private. Do not select or reuse the production project.
2. In the new project's **Connect** panel, select the **Session pooler** connection details. Use its host, port, database, username, and password in the API service. Session pooler is suitable for a conventional Django/PostgreSQL connection; use SSL mode `require`. For Supabase's pooler username, keep the project suffix (usually `postgres.<project-ref>`), since Django checks that the project reference matches.
3. Link this repository to Render and create a Blueprint from the root `render.yaml`. It defines one staging API web service and one staging static frontend. The Blueprint's `sync: false` fields prompt for the database values, the frontend URL, and a staging-only `STAGING_TEST_PASSWORD`. Keep secret values private. Do not copy them into Git, the frontend service, or a public issue.
4. Set `STAGING_PROJECT_REF` to the reference from the staging project's URL. Set `FRONTEND_HOST` to the public staging frontend origin, such as `https://<your-frontend>.onrender.com`. The API allow-list and frontend API host are wired to the API service's public Render hostname.
5. Deploy the Blueprint. The API start command applies Django migrations against the configured staging database before starting Gunicorn. Verify the API service health at `/api/v1/health/` and open the static frontend URL. The health endpoint confirms that Django responds; it does not prove database connectivity.
6. In the Render API service's Shell, run the seed command once. It is safe to run again to restore missing fixture records:

   ```sh
   python manage.py seed_staging_data
   ```

   Use the same private `STAGING_TEST_PASSWORD` configured on the API service to sign in as any of `TEST_STUDENT_01` through `TEST_STUDENT_12`, `TEST_ALUMNI_01` through `TEST_ALUMNI_05`, or `TEST_FACULTY_01` through `TEST_FACULTY_03`. These are fictional test users, and none has Django admin privileges. The fixture creates profiles, posts, follows, connections, questions, answers, comments, opportunities, conversations, messages, notifications, and open message reports with a mix of moderation states.

## Run locally against staging

Create `backend/.env.staging` from its example and fill it only with the separate staging project's credentials. Keep the secret values out of terminal transcripts and source control. In PowerShell:

```powershell
cd backend
$env:CAMPUSCONNECT_ENV = 'staging'
python manage.py check
python manage.py showmigrations
python manage.py migrate --plan
```

Review that the configured host and username identify the staging project before applying migrations. To apply them, run `python manage.py migrate`. Then run `python manage.py seed_staging_data` to add the fictional fixtures.

For local frontend development against this API, create `frontend/.env.staging` from its example and set `VITE_API_HOST` to the staging API hostname. From `frontend`, run `npm ci`, then `npm run dev -- --mode staging`.

## Existing application constraints

- User sign-in uses Django JWT endpoints. The current API has no public registration endpoint; the management seed command creates the staged QA accounts.
- Media uploads and WebSocket chat are not part of the existing stack. Messages use the current REST API.
- The staging Blueprint is separate from production, but account-level service limits and database costs are managed in your own provider accounts.

## Local checks

From `frontend`, run `npm run lint` and `npm run build`. From `backend`, with the development environment configured, run `python manage.py check` and `python manage.py makemigrations --check --dry-run`. These checks do not apply database migrations.
