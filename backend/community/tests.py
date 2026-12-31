from datetime import timedelta
from io import BytesIO
from unittest.mock import patch
from django.contrib.auth import get_user_model
from django.core import mail
from django.core.management import call_command
from django.core.files.uploadedfile import SimpleUploadedFile
from django.utils import timezone
from django.test import override_settings
from PIL import Image
from rest_framework.test import APITestCase
from ask.models import Question, Answer
from opportunities.models import Opportunity
from community.models import CampusEvent, PosterSeen, Preferences, SavedItem
from notifications.models import Notification


class CommunityTests(APITestCase):
    def setUp(self):
        User = get_user_model()
        self.student = User.objects.create_user(username='student', email='student@example.test', user_type='student', verification_status='verified')
        self.mentor = User.objects.create_user(username='mentor', email='mentor@example.test', user_type='faculty', verification_status='verified')
        self.other = User.objects.create_user(username='other', email='other@example.test', user_type='student', verification_status='verified')
        self.staff = User.objects.create_user(username='staff', email='staff@example.test', user_type='faculty', is_staff=True)
        self.question = Question.objects.create(author=self.student, title='Question', description='Details', moderation_status='approved')
        self.opportunity = Opportunity.objects.create(author=self.mentor, title='Hackathon', opportunity_type='hackathon',
            description='Campus event', moderation_status='approved', deadline=timezone.localdate() + timedelta(days=2))
        self.client.force_authenticate(self.student)

    def test_saved_items_are_private_and_stage_persists(self):
        url = '/api/v1/community/saved/'
        payload = {'kind': 'opportunity', 'object_id': self.opportunity.pk, 'stage': 'Applied'}
        self.assertEqual(self.client.post(url, payload, format='json').status_code, 200)
        self.assertEqual(self.client.get(url).json()[0]['stage'], 'Applied')
        self.client.force_authenticate(self.other)
        self.assertEqual(self.client.get(url).json(), [])
        self.client.delete(url, payload, format='json')
        self.assertEqual(SavedItem.objects.count(), 1)
        self.client.force_authenticate(self.student)
        self.assertEqual(self.client.delete(url, payload, format='json').status_code, 204)

    def test_pending_targets_and_reactions(self):
        pending = Question.objects.create(author=self.other, title='Pending', description='Hidden')
        url = '/api/v1/community/reactions/'
        self.assertEqual(self.client.post(url, {'kind': 'question', 'object_id': pending.pk, 'value': 'like'}, format='json').status_code, 404)
        payload = {'kind': 'question', 'object_id': self.question.pk, 'value': 'helpful'}
        self.assertEqual(self.client.post(url, payload, format='json').status_code, 200)
        result = self.client.get(url, {'kind': 'question', 'object_id': self.question.pk}).json()
        self.assertEqual(result['counts']['helpful'], 1)
        self.client.post(url, {**payload, 'value': None}, format='json')
        self.assertEqual(self.client.get(url, {'kind': 'question', 'object_id': self.question.pk}).json()['counts'], {})
        votes = '/api/v1/community/votes/'
        self.assertEqual(self.client.post(votes, {'kind': 'question', 'object_id': self.question.pk, 'direction': 1}, format='json').status_code, 200)
        self.assertEqual(self.client.get(votes, {'kind': 'question', 'object_id': self.question.pk}).json()['up'], 1)
        self.client.post(votes, {'kind': 'question', 'object_id': self.question.pk, 'direction': None}, format='json')
        self.assertEqual(self.client.get(votes, {'kind': 'question', 'object_id': self.question.pk}).json()['up'], 0)

    def test_mentorship_permissions(self):
        url = '/api/v1/community/mentorship/'
        response = self.client.post(url, {'mentor_id': self.mentor.pk, 'goal': 'Research guidance'}, format='json')
        self.assertEqual(response.status_code, 201)
        detail = url + str(response.json()['id']) + '/'
        self.assertEqual(self.client.patch(detail, {'status': 'accepted'}, format='json').status_code, 403)
        self.client.force_authenticate(self.other)
        self.assertEqual(self.client.get(url).json(), [])
        self.client.force_authenticate(self.mentor)
        self.assertEqual(self.client.patch(detail, {'status': 'accepted'}, format='json').status_code, 200)

    def test_group_membership_and_event_moderation(self):
        group = self.client.post('/api/v1/community/groups/', {'name': 'Robotics', 'description': 'Club'}, format='json').json()['id']
        self.client.force_authenticate(self.other)
        posts = f'/api/v1/community/groups/{group}/posts/'
        self.assertEqual(self.client.post(posts, {'content': 'Hello'}, format='json').status_code, 403)
        self.client.post(f'/api/v1/community/groups/{group}/membership/', {'action': 'join'}, format='json')
        self.assertEqual(self.client.post(posts, {'content': 'Hello'}, format='json').status_code, 201)
        event = self.client.post('/api/v1/community/events/', {'title': 'Seminar', 'description': 'Talk',
            'starts_at': (timezone.now() + timedelta(days=1)).isoformat()}, format='json').json()['id']
        self.assertEqual(self.client.get('/api/v1/community/events/').json(), [])
        moderation = f'/api/v1/community/events/moderation/{event}/'
        self.assertEqual(self.client.post(moderation, {'action': 'approve'}, format='json').status_code, 403)
        self.client.force_authenticate(self.staff)
        self.assertEqual(self.client.post(moderation, {'action': 'approve'}, format='json').status_code, 200)
        self.client.force_authenticate(self.other)
        self.assertEqual(self.client.post(f'/api/v1/community/events/{event}/registration/', {'action': 'register'}, format='json').status_code, 200)
        self.assertTrue(self.client.get('/api/v1/community/events/').json()[0]['registered'])

    def test_latest_approved_poster_claim_once_per_user(self):
        image = BytesIO()
        Image.new('RGB', (40, 40), 'purple').save(image, 'PNG')
        upload = SimpleUploadedFile('poster.png', image.getvalue(), content_type='image/png')
        response = self.client.post('/api/v1/opportunities/', {'title': 'Poster event', 'opportunity_type': 'event',
            'description': 'Details', 'poster': upload}, format='multipart')
        self.assertEqual(response.status_code, 201, response.content)
        pk = response.json()['id']
        claim = '/api/v1/opportunities/poster/claim/'
        self.assertIsNone(self.client.post(claim).json()['poster'])
        Opportunity.objects.filter(pk=pk).update(moderation_status='approved')
        self.assertEqual(self.client.post(claim).json()['poster']['id'], pk)
        self.assertIsNone(self.client.post(claim).json()['poster'])
        self.client.force_authenticate(self.other)
        self.assertEqual(self.client.post(claim).json()['poster']['id'], pk)
        image_response = self.client.get(f'/api/v1/opportunities/{pk}/poster/')
        self.assertEqual(image_response.status_code, 200)
        self.assertEqual(image_response['Content-Type'], 'image/jpeg')
        self.assertEqual(PosterSeen.objects.filter(opportunity_id=pk).count(), 2)

    def test_preferences_and_idempotent_reminders(self):
        self.client.patch('/api/v1/community/preferences/', {'in_app': True, 'email_reminders': True, 'theme': 'dark'}, format='json')
        self.client.post('/api/v1/community/saved/', {'kind': 'opportunity', 'object_id': self.opportunity.pk}, format='json')
        call_command('send_opportunity_reminders', verbosity=0)
        call_command('send_opportunity_reminders', verbosity=0)
        self.assertEqual(Notification.objects.filter(recipient=self.student, notification_type='deadline').count(), 1)
        self.assertEqual(len(mail.outbox), 0)
        self.assertEqual(Preferences.objects.get(user=self.student).theme, 'dark')

    @override_settings(MAILERS={'default': {'BACKEND': 'django.core.mail.backends.smtp.EmailBackend',
                                          'OPTIONS': {'host': 'smtp.example.test'}}})
    @patch('community.management.commands.send_opportunity_reminders.EmailMessage.send', return_value=1)
    def test_email_requires_opt_in_and_is_deduplicated(self, send):
        self.client.post('/api/v1/community/saved/', {'kind': 'opportunity', 'object_id': self.opportunity.pk}, format='json')
        call_command('send_opportunity_reminders', send_email=True, verbosity=0)
        send.assert_not_called()
        Preferences.objects.filter(user=self.student).update(email_reminders=True)
        call_command('send_opportunity_reminders', send_email=True, verbosity=0)
        call_command('send_opportunity_reminders', send_email=True, verbosity=0)
        send.assert_called_once_with(using='default')
