from django.conf import settings
from rest_framework.throttling import AnonRateThrottle


class LoginThrottle(AnonRateThrottle):
    scope = 'login'

    def get_rate(self):
        return settings.LOGIN_RATE_LIMIT
