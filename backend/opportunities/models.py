
from django.conf import settings
from django.db import models


class Opportunity(models.Model):

    OPPORTUNITY_TYPES = [
        ('job', 'Job'),
        ('internship', 'Internship'),
        ('hackathon', 'Hackathon'),
        ('competition', 'Competition'),
        ('research', 'Research'),
        ('scholarship', 'Scholarship'),
        ('workshop', 'Workshop'),
        ('event', 'Event'),
    ]

    MODERATION_STATUS = [
        ('pending', 'Pending'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
    ]

    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='posted_opportunities'
    )

    title = models.CharField(max_length=255)
    opportunity_type = models.CharField(
        max_length=30,
        choices=OPPORTUNITY_TYPES
    )

    organization = models.CharField(max_length=255, blank=True)
    description = models.TextField()
    application_url = models.URLField(blank=True)

    deadline = models.DateField(null=True, blank=True)
    poster_data = models.BinaryField(null=True, blank=True, editable=False)
    poster_mime = models.CharField(max_length=30, blank=True, editable=False)

    moderation_status = models.CharField(
        max_length=20,
        choices=MODERATION_STATUS,
        default='pending'
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'Opportunity'
        verbose_name_plural = 'Opportunities'


    def __str__(self):
        return self.title
