from django.conf import settings
from django.db import models

User = settings.AUTH_USER_MODEL


class SavedItem(models.Model):
    KINDS = [('question', 'Question'), ('post', 'Post'), ('opportunity', 'Opportunity')]
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    kind = models.CharField(max_length=20, choices=KINDS)
    object_id = models.PositiveBigIntegerField()
    stage = models.CharField(max_length=20, default='Saved')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=['user', 'kind', 'object_id'], name='unique_saved_target')]


class Reaction(models.Model):
    TARGETS = [('question', 'Question'), ('answer', 'Answer'), ('post', 'Post')]
    VALUES = [('helpful', 'Helpful'), ('like', 'Like'), ('insightful', 'Insightful')]
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    kind = models.CharField(max_length=20, choices=TARGETS)
    object_id = models.PositiveBigIntegerField()
    value = models.CharField(max_length=20, choices=VALUES)

    class Meta:
        constraints = [models.UniqueConstraint(fields=['user', 'kind', 'object_id'], name='unique_reaction_target')]


class Vote(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    kind = models.CharField(max_length=20, choices=[('question', 'Question'), ('answer', 'Answer')])
    object_id = models.PositiveBigIntegerField()
    direction = models.SmallIntegerField()

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['user', 'kind', 'object_id'], name='unique_vote_target'),
            models.CheckConstraint(condition=models.Q(direction__in=[-1, 1]), name='valid_vote_direction'),
        ]


class Mentorship(models.Model):
    requester = models.ForeignKey(User, on_delete=models.CASCADE, related_name='mentorship_requests')
    mentor = models.ForeignKey(User, on_delete=models.CASCADE, related_name='mentorship_inbox')
    goal = models.TextField(max_length=2000)
    status = models.CharField(max_length=20, default='pending', choices=[
        ('pending', 'Pending'), ('accepted', 'Accepted'), ('declined', 'Declined'), ('closed', 'Closed')])
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=['requester', 'mentor'], name='unique_mentor_pair')]


class Group(models.Model):
    name = models.CharField(max_length=120, unique=True)
    description = models.TextField(max_length=3000)
    creator = models.ForeignKey(User, on_delete=models.CASCADE)
    members = models.ManyToManyField(User, related_name='campus_groups', blank=True)
    created_at = models.DateTimeField(auto_now_add=True)


class GroupPost(models.Model):
    group = models.ForeignKey(Group, on_delete=models.CASCADE, related_name='posts')
    author = models.ForeignKey(User, on_delete=models.CASCADE)
    content = models.TextField(max_length=5000)
    created_at = models.DateTimeField(auto_now_add=True)


class CampusEvent(models.Model):
    title = models.CharField(max_length=255)
    description = models.TextField(max_length=5000)
    location = models.CharField(max_length=255, blank=True)
    starts_at = models.DateTimeField()
    author = models.ForeignKey(User, on_delete=models.CASCADE)
    moderation_status = models.CharField(max_length=20, default='pending')
    attendees = models.ManyToManyField(User, related_name='campus_events', blank=True)
    created_at = models.DateTimeField(auto_now_add=True)


class Preferences(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    in_app = models.BooleanField(default=True)
    email_reminders = models.BooleanField(default=False)
    theme = models.CharField(max_length=10, default='system', choices=[('system', 'System'), ('light', 'Light'), ('dark', 'Dark')])


class PosterSeen(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    opportunity = models.ForeignKey('opportunities.Opportunity', on_delete=models.CASCADE)
    seen_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=['user', 'opportunity'], name='unique_poster_seen')]


class ReminderDelivery(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    opportunity = models.ForeignKey('opportunities.Opportunity', on_delete=models.CASCADE)
    deadline = models.DateField()
    channel = models.CharField(max_length=10)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=['user', 'opportunity', 'deadline', 'channel'], name='unique_deadline_delivery')]
