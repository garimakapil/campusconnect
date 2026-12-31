
from django.conf import settings
from django.db import models


class Post(models.Model):

    POST_TYPES = [
        ('article', 'Article'),
        ('experience', 'Personal Experience'),
        ('career_advice', 'Career Advice'),
        ('project', 'Project'),
        ('achievement', 'Achievement'),
        ('resource', 'Learning Resource'),
        ('technical', 'Technical Post'),
        ('college', 'College-related'),
    ]

    MODERATION_STATUS = [
        ('pending', 'Pending'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
    ]

    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='share_posts'
    )

    post_type = models.CharField(
        max_length=30,
        choices=POST_TYPES,
        default='experience'
    )

    title = models.CharField(max_length=255, blank=True)
    content = models.TextField()

    moderation_status = models.CharField(
        max_length=20,
        choices=MODERATION_STATUS,
        default='pending'
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.title or f"{self.get_post_type_display()} by {self.author}"

