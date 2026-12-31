from rest_framework import serializers
from .models import Profile, Follow, Connection
from django.db.models import Q


class ProfileSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)
    user_type = serializers.CharField(source='user.user_type', read_only=True)
    verification_status = serializers.CharField(source='user.verification_status', read_only=True)
    followers_count = serializers.SerializerMethodField()
    following_count = serializers.SerializerMethodField()
    connections_count = serializers.SerializerMethodField()

    class Meta:
        model = Profile
        exclude = ('user', 'created_at', 'updated_at')
        read_only_fields = ('id',)

    def get_followers_count(self, obj):
        return Follow.objects.filter(following=obj.user).count()

    def get_following_count(self, obj):
        return Follow.objects.filter(follower=obj.user).count()

    def get_connections_count(self, obj):
        return Connection.objects.filter(
            Q(requester=obj.user, status='accepted') |
            Q(recipient=obj.user, status='accepted')
        ).count()


from accounts.models import User



class PublicProfileSerializer(serializers.ModelSerializer):
    user_id = serializers.IntegerField(source='user.id', read_only=True)
    username = serializers.CharField(source='user.username', read_only=True)
    user_type = serializers.CharField(source='user.user_type', read_only=True)
    verification_status = serializers.CharField(
        source='user.verification_status',
        read_only=True
    )

    is_following = serializers.SerializerMethodField()
    connection_status = serializers.SerializerMethodField()
    connection_id = serializers.SerializerMethodField()


    followers_count = serializers.SerializerMethodField()
    following_count = serializers.SerializerMethodField()
    connections_count = serializers.SerializerMethodField()

    class Meta:
        model = Profile
        fields = [
            'id',
            'user_id',
            'username',
            'user_type',
            'verification_status',
            'department',
            'batch_year',
            'graduation_year',
            'bio',
            'skills',
            'interests',
            'education',
            'experience',
            'projects',
            'company',
            'job_title',
            'is_following',
            'connection_status',
            'connection_id',
            'followers_count',
            'following_count',
            'connections_count',
        ]

    def get_is_following(self, obj):
        if hasattr(obj, 'qa_following'):
            return obj.qa_following
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return False

        return Follow.objects.filter(
            follower=request.user,
            following=obj.user
        ).exists()

    def get_connection_status(self, obj):
        if hasattr(obj, 'qa_sent_status'):
            if obj.qa_sent_status:
                return f"sent_{obj.qa_sent_status}"
            if obj.qa_received_status:
                return f"received_{obj.qa_received_status}"
            return None
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return None

        outgoing = Connection.objects.filter(
            requester=request.user,
            recipient=obj.user
        ).first()

        if outgoing:
            return f"sent_{outgoing.status}"

        incoming = Connection.objects.filter(
            requester=obj.user,
            recipient=request.user
        ).first()

        if incoming:
            return f"received_{incoming.status}"

        return None

    def get_connection_id(self, obj):
        if hasattr(obj, 'qa_sent_id'):
            return obj.qa_sent_id or obj.qa_received_id
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return None

        connection = Connection.objects.filter(
            requester=request.user,
            recipient=obj.user
        ).first()

        if not connection:
            connection = Connection.objects.filter(
                requester=obj.user,
                recipient=request.user
            ).first()

        return connection.id if connection else None


    def get_followers_count(self, obj):
        if hasattr(obj, 'qa_followers'):
            return obj.qa_followers
        return Follow.objects.filter(following=obj.user).count()

    def get_following_count(self, obj):
        if hasattr(obj, 'qa_followed'):
            return obj.qa_followed
        return Follow.objects.filter(follower=obj.user).count()

    def get_connections_count(self, obj):
        if hasattr(obj, 'qa_sent_accepted'):
            return obj.qa_sent_accepted + obj.qa_received_accepted
        return Connection.objects.filter(
            Q(requester=obj.user, status='accepted') |
            Q(recipient=obj.user, status='accepted')
        ).count()
