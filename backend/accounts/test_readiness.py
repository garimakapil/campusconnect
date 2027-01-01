from unittest.mock import patch

from django.db import OperationalError
from django.test import TestCase


class ReadinessTests(TestCase):
    def test_database_ready(self):
        response = self.client.get('/api/v1/ready/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {'status': 'ready'})
        self.assertIn('no-store', response['Cache-Control'])

    @patch('accounts.views.connection.cursor', side_effect=OperationalError('private connection detail'))
    def test_database_failure_is_unavailable_without_details(self, cursor):
        response = self.client.get('/api/v1/ready/')
        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.json(), {'status': 'unavailable'})
        self.assertNotIn('private', response.content.decode())

    def test_readiness_rejects_writes(self):
        self.assertEqual(self.client.post('/api/v1/ready/').status_code, 405)
