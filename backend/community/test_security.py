from datetime import timedelta
from io import BytesIO

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.db import IntegrityError, transaction
from django.test import override_settings
from django.utils import timezone
from PIL import Image
from rest_framework.test import APITestCase

from ask.models import Answer, Question
from campus_profiles.models import Connection
from community.models import CampusEvent, Vote
from messaging.models import Conversation
from opportunities.models import Opportunity


class SecurityRegressionTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        user = get_user_model()
        cls.student = user.objects.create_user('student', 'student@example.test', 'test-password-123', user_type='student', verification_status='verified')
        cls.mentor = user.objects.create_user('mentor', 'mentor@example.test', 'test-password-123', user_type='faculty', verification_status='verified')
        cls.outsider = user.objects.create_user('outsider', 'outsider@example.test', 'test-password-123', user_type='student', verification_status='verified')
        cls.staff = user.objects.create_user('staff', 'staff@example.test', 'test-password-123', user_type='faculty', is_staff=True)

    def setUp(self):
        cache.clear()

    def test_authentication_and_refresh(self):
        self.assertEqual(self.client.get('/api/v1/profile/me/').status_code, 401)
        self.assertEqual(self.client.get('/api/v1/profile/me/', HTTP_AUTHORIZATION='Bearer invalid').status_code, 401)
        response = self.client.post('/api/v1/auth/login/', {'username': 'student', 'password': 'test-password-123'}, format='json')
        self.assertEqual(response.status_code, 200)
        tokens = response.json()
        self.assertEqual(self.client.get('/api/v1/profile/me/', HTTP_AUTHORIZATION='Bearer ' + tokens['access']).status_code, 200)
        self.assertEqual(self.client.post('/api/v1/auth/refresh/', {'refresh': tokens['refresh']}, format='json').status_code, 200)
        self.assertEqual(self.client.post('/api/v1/auth/refresh/', {'refresh': 'invalid'}, format='json').status_code, 401)
        self.student.is_active = False
        self.student.save(update_fields=['is_active'])
        self.assertEqual(self.client.get('/api/v1/profile/me/', HTTP_AUTHORIZATION='Bearer ' + tokens['access']).status_code, 401)

    @override_settings(LOGIN_RATE_LIMIT='2/min')
    def test_login_rate_limit(self):
        for _ in range(2):
            self.assertEqual(self.client.post('/api/v1/auth/login/', {'username': 'student', 'password': 'wrong'}, format='json').status_code, 401)
        self.assertEqual(self.client.post('/api/v1/auth/login/', {'username': 'student', 'password': 'wrong'},
            format='json', HTTP_X_FORWARDED_FOR='203.0.113.10').status_code, 429)

    def test_private_conversation_and_block(self):
        Connection.objects.create(requester=self.student, recipient=self.mentor, status='accepted')
        self.client.force_authenticate(self.student)
        conversation = self.client.post('/api/v1/messages/conversations/', {'user_id': self.mentor.pk}, format='json').json()['id']
        url = f'/api/v1/messages/conversations/{conversation}/messages/'
        self.assertEqual(self.client.post(url, {'body': 'Private message'}, format='json').status_code, 201)
        self.client.force_authenticate(self.outsider)
        self.assertEqual(self.client.get(url).status_code, 404)
        self.assertEqual(self.client.post(url, {'body': 'Intrusion'}, format='json').status_code, 404)
        self.client.force_authenticate(self.mentor)
        self.assertEqual(self.client.post(f'/api/v1/messages/users/{self.student.pk}/block/').status_code, 200)
        self.client.force_authenticate(self.student)
        self.assertEqual(self.client.post(url, {'body': 'Blocked'}, format='json').status_code, 403)
        self.assertEqual(Conversation.objects.count(), 1)

    def test_management_and_pending_poster_access(self):
        item = Opportunity.objects.create(author=self.student, title='Private', opportunity_type='event', description='Pending', poster_data=b'jpeg', poster_mime='image/jpeg')
        self.client.force_authenticate(self.outsider)
        self.assertEqual(self.client.get('/api/v1/management/moderation/queue/').status_code, 403)
        self.assertEqual(self.client.get(f'/api/v1/opportunities/{item.pk}/poster/').status_code, 404)
        self.client.force_authenticate(self.student)
        self.assertEqual(self.client.get(f'/api/v1/opportunities/{item.pk}/poster/').status_code, 200)
        self.client.force_authenticate(self.staff)
        self.assertEqual(self.client.get(f'/api/v1/opportunities/{item.pk}/poster/').status_code, 200)
        self.assertEqual(self.client.get('/api/v1/management/owner/users/').status_code, 403)

    def test_poster_validation_and_normalization(self):
        self.client.force_authenticate(self.student)
        url = '/api/v1/opportunities/'
        data = {'title': 'Event', 'opportunity_type': 'event', 'description': 'Details'}
        for upload in [SimpleUploadedFile('fake.png', b'not an image', content_type='image/png'),
                       SimpleUploadedFile('large.png', b'x' * (3 * 1024 * 1024 + 1), content_type='image/png')]:
            self.assertEqual(self.client.post(url, {**data, 'poster': upload}, format='multipart').status_code, 400)
        image = BytesIO()
        Image.new('RGB', (20, 20), 'blue').save(image, 'PNG')
        upload = SimpleUploadedFile('poster.png', image.getvalue(), content_type='image/png')
        response = self.client.post(url, {**data, 'poster': upload}, format='multipart')
        self.assertEqual(response.status_code, 201)
        self.assertEqual(Opportunity.objects.get(pk=response.json()['id']).poster_mime, 'image/jpeg')

    def test_hidden_parent_cannot_be_accepted_or_reacted_to(self):
        question = Question.objects.create(author=self.student, title='Hidden', description='Hidden')
        answer = Answer.objects.create(author=self.mentor, question=question, content='Hidden answer', moderation_status='approved')
        self.client.force_authenticate(self.student)
        self.assertEqual(self.client.post(f'/api/v1/ask/answers/{answer.pk}/accept/').status_code, 404)
        self.assertEqual(self.client.post('/api/v1/community/reactions/', {'kind': 'answer', 'object_id': answer.pk, 'value': 'helpful'}, format='json').status_code, 404)

    def test_vote_constraint_and_expired_event(self):
        with self.assertRaises(IntegrityError), transaction.atomic():
            Vote.objects.create(user=self.student, kind='question', object_id=1, direction=0)
        event = CampusEvent.objects.create(author=self.student, title='Past', description='Past', starts_at=timezone.now() - timedelta(days=1), moderation_status='approved')
        self.client.force_authenticate(self.student)
        url = f'/api/v1/community/events/{event.pk}/registration/'
        self.assertEqual(self.client.post(url, {'action': 'register'}, format='json').status_code, 400)
        self.assertEqual(self.client.post(url, {'action': 'cancel'}, format='json').status_code, 200)
