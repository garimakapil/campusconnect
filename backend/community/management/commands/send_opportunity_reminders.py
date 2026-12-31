from datetime import timedelta
from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.core.mail import EmailMessage
from django.db import transaction
from django.utils import timezone
from notifications.models import Notification
from opportunities.models import Opportunity
from community.models import Preferences, ReminderDelivery, SavedItem


class Command(BaseCommand):
    help = 'Create due reminders for saved opportunities. Email requires explicit --send-email and SMTP.'

    def add_arguments(self, parser):
        parser.add_argument('--send-email', action='store_true')

    def handle(self, *args, **options):
        email = options['send_email']
        config = settings.MAILERS.get('default', {})
        if email and (config.get('BACKEND') != 'django.core.mail.backends.smtp.EmailBackend' or not config.get('OPTIONS', {}).get('host')):
            raise CommandError('Configure the SMTP email backend and host before sending email.')
        today = timezone.localdate()
        count = 0
        rows = SavedItem.objects.filter(kind='opportunity', stage__in=['Saved', 'Applied', 'Interview']).select_related('user')
        for row in rows:
            opportunity = Opportunity.objects.filter(pk=row.object_id, moderation_status='approved',
                deadline__range=(today, today + timedelta(days=3))).first()
            if not opportunity:
                continue
            prefs, _ = Preferences.objects.get_or_create(user=row.user)
            channels = (['in_app'] if prefs.in_app else []) + (['email'] if email and prefs.email_reminders and row.user.email else [])
            for channel in channels:
                with transaction.atomic():
                    delivery, created = ReminderDelivery.objects.get_or_create(user=row.user, opportunity=opportunity,
                        deadline=opportunity.deadline, channel=channel)
                    if not created:
                        continue
                    message = f'{opportunity.title} closes on {opportunity.deadline}.'
                    if channel == 'in_app':
                        Notification.objects.create(recipient=row.user, notification_type='deadline', text=message[:240],
                            target_url=f'/opportunities#opportunity-{opportunity.pk}')
                    else:
                        EmailMessage('CampusConnect opportunity reminder', message,
                            settings.DEFAULT_FROM_EMAIL, [row.user.email]).send(using='default')
                    count += 1
        self.stdout.write(f'Created {count} reminder deliveries.')
