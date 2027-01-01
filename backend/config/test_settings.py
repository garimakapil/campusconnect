"""Isolated SQLite settings for local automated tests and migration generation."""
import os

os.environ['CAMPUSCONNECT_ENV'] = 'development'
os.environ['DJANGO_SECRET_KEY'] = 'local-test-only-not-for-deployment-00000000'
os.environ['DJANGO_DEBUG'] = 'true'
os.environ['DB_NAME'] = 'local-test-only'
os.environ['DB_USER'] = 'local-test-only'
os.environ['DB_PASSWORD'] = 'local-test-only'
os.environ['DB_HOST'] = '127.0.0.1'

from .settings import *  # noqa: F403

DATABASES = {'default': {
    'ENGINE': 'django.db.backends.sqlite3',
    'NAME': os.environ.get('CAMPUSCONNECT_TEST_SQLITE', ':memory:'),
    'OPTIONS': {'timeout': 30, 'transaction_mode': 'IMMEDIATE'},
}}
MAILERS = {'default': {'BACKEND': 'django.core.mail.backends.locmem.EmailBackend'}}
ALLOWED_HOSTS = ['localhost', '127.0.0.1']
CORS_ALLOWED_ORIGINS = ['http://127.0.0.1:5178', 'http://localhost:5178']
QA_FIXTURES_ENABLED = True
LOGIN_RATE_LIMIT = '1000/min'
