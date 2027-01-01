"""Local CI PostgreSQL service only. Never use for a deployed environment."""
from .test_settings import *  # noqa: F403

DATABASES = {'default': {
    'ENGINE': 'django.db.backends.postgresql',
    'NAME': 'campusconnect_ci',
    'USER': 'campusconnect_ci',
    'PASSWORD': 'ci-service-only',
    'HOST': '127.0.0.1',
    'PORT': '5432',
    'TEST': {'NAME': 'test_campusconnect_ci'},
}}
