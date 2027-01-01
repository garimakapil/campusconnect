# Community features

## Setup

Install the backend requirements, then run Django checks and review the migration plan for the intended environment before migrating.

```powershell
cd backend
python -m pip install -r requirements.txt
$env:CAMPUSCONNECT_ENV = 'staging'
python manage.py check
python manage.py migrate --plan
python manage.py migrate
```

Staging requires its existing isolated Supabase configuration. Use the appropriate environment for each deployment. The migrations add tables and optional poster fields.

## Behavior

- Saved questions, posts and opportunities and application stages are stored per account. Existing browser saves are imported on first use when their targets remain available.
- Students can request mentorship from verified alumni or faculty. Mentors can accept or decline, and either participant can close a request.
- Members can create and join groups and post in group discussions.
- Campus events require staff approval before members can register or cancel registration.
- Questions and answers support votes. Questions, answers and posts support reactions.
- Members can choose light, dark or system appearance and notification preferences.
- An optional opportunity poster accepts PNG, JPEG or WebP up to 3 MB and 16 megapixels. The server validates and re-encodes the image as JPEG. Staff can preview it in the moderation queue.
- On opening the authenticated app, the newest approved opportunity with a poster is claimed once per account across devices. Dismissing it or reopening the app does not show that poster again. A newer approved poster can appear on a later open.

## Reminders

Schedule `python manage.py send_opportunity_reminders` daily to create in-app reminders for saved opportunities due within three days. Deliveries are deduplicated by account, opportunity, deadline and channel.

To send opted-in email reminders, configure `EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend`, `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD`, `EMAIL_USE_TLS` and `DEFAULT_FROM_EMAIL` in the deployment environment. Schedule `python manage.py send_opportunity_reminders --send-email`. Email sending is disabled unless this flag is supplied and SMTP is configured. Configure the scheduler and mail provider in the deployment environment.

## Tests

Run `python manage.py test community --settings=config.test_settings` for isolated SQLite API tests. The test settings never use the configured PostgreSQL database.
