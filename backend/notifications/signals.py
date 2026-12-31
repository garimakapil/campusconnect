from django.db.models.signals import post_save, pre_save
from django.dispatch import receiver

from ask.models import Answer, Comment
from campus_profiles.models import Connection, Follow
from messaging.models import Message
from shares.models import Post
from .services import create_notification


@receiver(post_save, sender=Follow)
def notify_follow(sender, instance, created, **kwargs):
    if created:
        create_notification(instance.following, instance.follower, 'follow', f'{instance.follower.username} started following you.', f'/connect/people/{instance.follower_id}')


@receiver(pre_save, sender=Connection)
def remember_connection_status(sender, instance, **kwargs):
    instance._previous_status = None
    if instance.pk:
        instance._previous_status = sender.objects.filter(pk=instance.pk).values_list('status', flat=True).first()


@receiver(post_save, sender=Connection)
def notify_connection(sender, instance, created, **kwargs):
    if created and instance.status == 'pending':
        create_notification(instance.recipient, instance.requester, 'connection_request', f'{instance.requester.username} sent you a connection request.', '/connect')
    elif not created and instance._previous_status != instance.status:
        if instance.status == 'accepted':
            kind = 'connection_accepted'
            text = f'{instance.recipient.username} accepted your connection request.'
        elif instance.status == 'rejected':
            kind = 'connection_rejected'
            text = f'{instance.recipient.username} declined your connection request.'
        else:
            return
        create_notification(instance.requester, instance.recipient, kind, text, f'/connect/people/{instance.recipient_id}')


@receiver(pre_save, sender=Answer)
def remember_answer_state(sender, instance, **kwargs):
    instance._previous_answer_state = None
    if instance.pk:
        instance._previous_answer_state = sender.objects.filter(pk=instance.pk).values('moderation_status', 'is_accepted').first()


@receiver(post_save, sender=Answer)
def notify_answer_events(sender, instance, created, **kwargs):
    previous = getattr(instance, '_previous_answer_state', None) or {}
    became_approved = instance.moderation_status == 'approved' and previous.get('moderation_status') != 'approved'
    if became_approved:
        create_notification(instance.question.author, instance.author, 'answer', f'{instance.author.username} answered your question.', f'/ask/questions/{instance.question_id}')
    became_accepted = instance.is_accepted and not previous.get('is_accepted', False)
    if became_accepted and instance.moderation_status == 'approved':
        create_notification(instance.author, instance.question.author, 'answer_accepted', f'{instance.question.author.username} accepted your answer.', f'/ask/questions/{instance.question_id}')


@receiver(pre_save, sender=Comment)
def remember_comment_status(sender, instance, **kwargs):
    instance._previous_moderation_status = None
    if instance.pk:
        instance._previous_moderation_status = sender.objects.filter(pk=instance.pk).values_list('moderation_status', flat=True).first()


@receiver(post_save, sender=Comment)
def notify_comment(sender, instance, created, **kwargs):
    became_approved = instance.moderation_status == 'approved' and getattr(instance, '_previous_moderation_status', None) != 'approved'
    if became_approved:
        recipient = instance.answer.author
        create_notification(recipient, instance.author, 'comment', f'{instance.author.username} commented on an answer.', f'/ask/questions/{instance.answer.question_id}')


@receiver(pre_save, sender=Post)
def remember_post_status(sender, instance, **kwargs):
    instance._previous_moderation_status = None
    if instance.pk:
        instance._previous_moderation_status = sender.objects.filter(pk=instance.pk).values_list('moderation_status', flat=True).first()


@receiver(post_save, sender=Post)
def notify_approved_post(sender, instance, created, **kwargs):
    became_approved = instance.moderation_status == 'approved' and getattr(instance, '_previous_moderation_status', None) != 'approved'
    if became_approved:
        follower_ids = Follow.objects.filter(following=instance.author).values_list('follower_id', flat=True)
        for recipient in instance.author.followers.filter(pk__in=follower_ids).iterator():
            create_notification(recipient, instance.author, 'share', f'{instance.author.username} shared a new post.', '/share')


@receiver(post_save, sender=Message)
def notify_message(sender, instance, created, **kwargs):
    if created:
        recipient = instance.conversation.other_participant(instance.sender)
        create_notification(recipient, instance.sender, 'message', f'{instance.sender.username} sent you a message.', f'/messages?conversation={instance.conversation_id}')
