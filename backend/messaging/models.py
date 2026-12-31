from django.conf import settings
from django.db import models
from django.db.models import Q


class Conversation(models.Model):
    participant_one = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='message_conversations_one')
    participant_two = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='message_conversations_two')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['participant_one', 'participant_two'], name='unique_direct_conversation_pair'),
            models.CheckConstraint(condition=~Q(participant_one=models.F('participant_two')), name='conversation_participants_are_distinct'),
        ]
        ordering = ['-updated_at']

    def includes(self, user):
        return user.pk in (self.participant_one_id, self.participant_two_id)

    def other_participant(self, user):
        return self.participant_two if self.participant_one_id == user.pk else self.participant_one

    def __str__(self):
        return f'Conversation {self.pk}: {self.participant_one} / {self.participant_two}'


class Message(models.Model):
    conversation = models.ForeignKey(Conversation, on_delete=models.CASCADE, related_name='messages')
    sender = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='sent_messages')
    body = models.TextField(max_length=5000)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at', 'id']

    def __str__(self):
        return f'Message {self.pk} in conversation {self.conversation_id}'


class UserBlock(models.Model):
    blocker = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='message_blocks_made')
    blocked = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='message_blocks_received')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['blocker', 'blocked'], name='unique_message_user_block'),
            models.CheckConstraint(condition=~Q(blocker=models.F('blocked')), name='cannot_block_self_for_messages'),
        ]
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.blocker} blocked {self.blocked}'


class MessageReport(models.Model):
    STATUS_CHOICES = [('open', 'Open'), ('reviewed', 'Reviewed'), ('dismissed', 'Dismissed')]
    REASON_CHOICES = [
        ('spam', 'Spam'),
        ('harassment', 'Harassment or bullying'),
        ('inappropriate', 'Inappropriate content'),
        ('other', 'Other'),
    ]
    reporter = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='message_reports_made')
    reported_user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='message_reports_received')
    message = models.ForeignKey(Message, on_delete=models.SET_NULL, related_name='reports', null=True, blank=True)
    reason = models.CharField(max_length=24, choices=REASON_CHOICES)
    details = models.TextField(max_length=2000, blank=True)
    status = models.CharField(max_length=16, choices=STATUS_CHOICES, default='open')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'Report {self.pk} by {self.reporter} about {self.reported_user}'
