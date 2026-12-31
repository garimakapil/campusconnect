
from django.conf import settings
from django.db import models


class Question(models.Model):

    CATEGORY_CHOICES = [
        ('academics', 'Academics'),
        ('placements', 'Placements'),
        ('internships', 'Internships'),
        ('technology', 'Technology'),
        ('career', 'Career Guidance'),
        ('general', 'General'),
    ]

    MODERATION_STATUS = [
        ('pending', 'Pending'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
    ]

    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='questions'
    )

    title = models.CharField(max_length=250)

    description = models.TextField()

    category = models.CharField(
        max_length=30,
        choices=CATEGORY_CHOICES,
        default='general'
    )

    tags = models.CharField(
        max_length=300,
        blank=True
    )

    is_anonymous = models.BooleanField(default=False)

    moderation_status = models.CharField(
        max_length=20,
        choices=MODERATION_STATUS,
        default='pending'
    )

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.title



class Answer(models.Model):

    MODERATION_STATUS = [
        ('pending', 'Pending'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
    ]

    question = models.ForeignKey(
        Question,
        on_delete=models.CASCADE,
        related_name='answers'
    )

    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='answers'
    )

    content = models.TextField()

    moderation_status = models.CharField(
        max_length=20,
        choices=MODERATION_STATUS,
        default='pending'
    )

    is_accepted = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Answer by {self.author} on {self.question.title}"



class Comment(models.Model):

    MODERATION_STATUS = [
        ('pending', 'Pending'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
    ]

    answer = models.ForeignKey(
        Answer,
        on_delete=models.CASCADE,
        related_name='comments'
    )

    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='answer_comments'
    )

    content = models.TextField()

    moderation_status = models.CharField(
        max_length=20,
        choices=MODERATION_STATUS,
        default='pending'
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Comment by {self.author} on Answer {self.answer_id}"
