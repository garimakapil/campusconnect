from rest_framework import serializers
from .models import Conversation, Message, UserBlock


class MessageSerializer(serializers.ModelSerializer):
    sender_id = serializers.IntegerField(read_only=True)
    sender_username = serializers.CharField(source='sender.username', read_only=True)

    class Meta:
        model = Message
        fields = ['id', 'sender_id', 'sender_username', 'body', 'created_at']
        read_only_fields = fields


class ConversationSerializer(serializers.ModelSerializer):
    current_user_id = serializers.SerializerMethodField()
    other_user_id = serializers.SerializerMethodField()
    other_username = serializers.SerializerMethodField()
    last_message = serializers.SerializerMethodField()
    blocked_by_me = serializers.SerializerMethodField()
    blocked_me = serializers.SerializerMethodField()

    class Meta:
        model = Conversation
        fields = [
            'id', 'current_user_id', 'other_user_id', 'other_username',
            'last_message', 'blocked_by_me', 'blocked_me', 'created_at', 'updated_at',
        ]
        read_only_fields = fields

    def get_other_user(self, obj):
        return obj.other_participant(self.context['request'].user)

    def get_current_user_id(self, obj):
        return self.context['request'].user.pk

    def get_other_user_id(self, obj):
        return self.get_other_user(obj).pk

    def get_other_username(self, obj):
        return self.get_other_user(obj).username

    def get_last_message(self, obj):
        message = obj.messages.order_by('-created_at', '-id').first()
        return MessageSerializer(message).data if message else None

    def get_blocked_by_me(self, obj):
        return UserBlock.objects.filter(blocker=self.context['request'].user, blocked=self.get_other_user(obj)).exists()

    def get_blocked_me(self, obj):
        return UserBlock.objects.filter(blocker=self.get_other_user(obj), blocked=self.context['request'].user).exists()
