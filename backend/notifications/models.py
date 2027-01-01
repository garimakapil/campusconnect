from django.conf import settings
from django.db import models

class Notification(models.Model):
    TYPE_CHOICES = [
        ('follow', 'New follower'),
        ('connection_request', 'Connection request'),
        ('connection_accepted', 'Connection accepted'),
        ('connection_rejected', 'Connection request declined'),
        ('answer', 'New answer'),
        ('comment', 'New comment'),
        ('answer_accepted', 'Answer accepted'),
        ('share', 'New post'),
        ('message', 'New message'),
        ('mentorship', 'Mentorship update'),
        ('deadline', 'Opportunity deadline'),
    ]
    recipient = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='notifications')
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, related_name='notifications_triggered', null=True, blank=True)
    notification_type = models.CharField(max_length=32, choices=TYPE_CHOICES)
    text = models.CharField(max_length=240)
    target_url = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    read_at = models.DateTimeField(null=True, blank=True, db_index=True)

    class Meta:
        ordering = ['-created_at', '-id']
        indexes = [models.Index(fields=['recipient', 'read_at', '-created_at'], name='notif_recipient_read_idx')]

    @property
    def is_read(self):
        return self.read_at is not None

    def __str__(self):
        return f'{self.notification_type} notification for {self.recipient}'
