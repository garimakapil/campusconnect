from rest_framework import serializers
from .models import Notification

class NotificationSerializer(serializers.ModelSerializer):
    actor_username = serializers.CharField(source='actor.username', read_only=True, allow_null=True)
    is_read = serializers.BooleanField(read_only=True)

    class Meta:
        model = Notification
        fields = ['id', 'notification_type', 'text', 'actor_id', 'actor_username', 'target_url', 'created_at', 'read_at', 'is_read']
        read_only_fields = fields
