from rest_framework import serializers
from .models import CampusEvent, Group, Preferences, SavedItem, Reaction


class SavedInput(serializers.Serializer):
    kind = serializers.ChoiceField(choices=SavedItem.KINDS)
    object_id = serializers.IntegerField(min_value=1)
    stage = serializers.ChoiceField(choices=['Saved', 'Applied', 'Interview', 'Selected', 'Closed'], default='Saved')


class ReactionInput(serializers.Serializer):
    kind = serializers.ChoiceField(choices=Reaction.TARGETS)
    object_id = serializers.IntegerField(min_value=1)
    value = serializers.ChoiceField(choices=Reaction.VALUES, allow_null=True)


class PreferencesSerializer(serializers.ModelSerializer):
    class Meta:
        model = Preferences
        fields = ['in_app', 'email_reminders', 'theme']


class GroupSerializer(serializers.ModelSerializer):
    joined = serializers.SerializerMethodField()
    member_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Group
        fields = ['id', 'name', 'description', 'joined', 'member_count']
        read_only_fields = ['id', 'joined', 'member_count']

    def get_joined(self, obj):
        if hasattr(obj, 'qa_joined'):
            return obj.qa_joined
        return obj.members.filter(pk=self.context['request'].user.pk).exists()


class EventSerializer(serializers.ModelSerializer):
    registered = serializers.SerializerMethodField()
    attendee_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = CampusEvent
        fields = ['id', 'title', 'description', 'location', 'starts_at', 'registered', 'attendee_count', 'moderation_status']
        read_only_fields = ['id', 'registered', 'attendee_count', 'moderation_status']

    def get_registered(self, obj):
        if hasattr(obj, 'qa_registered'):
            return obj.qa_registered
        return obj.attendees.filter(pk=self.context['request'].user.pk).exists()
