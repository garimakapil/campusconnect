from .models import Notification

def create_notification(recipient, actor, notification_type, text, target_url=''):
    if recipient is None or actor is None or recipient.pk == actor.pk:
        return None
    from community.models import Preferences
    if Preferences.objects.filter(user=recipient, in_app=False).exists():
        return None
    return Notification.objects.create(
        recipient=recipient,
        actor=actor,
        notification_type=notification_type,
        text=text,
        target_url=target_url,
    )
