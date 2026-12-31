
from rest_framework import serializers
from .models import Question
from .models import Answer
from .models import Comment


class QuestionSerializer(serializers.ModelSerializer):
    author_name = serializers.SerializerMethodField()

    class Meta:
        model = Question
        fields = [
            'id',
            'title',
            'description',
            'category',
            'tags',
            'is_anonymous',
            'author_name',
            'created_at',
        ]
        read_only_fields = ['id', 'author_name', 'created_at']

    def get_author_name(self, obj):
        if obj.is_anonymous:
            return 'Anonymous'

        return obj.author.username

    

class AnswerSerializer(serializers.ModelSerializer):
    author_name = serializers.SerializerMethodField()
    can_accept = serializers.SerializerMethodField()

    class Meta:
        model = Answer
        fields = [
            'id',
            'question',
            'content',
            'author_name',
            'is_accepted',
            'can_accept',
            'created_at',
        ]
        read_only_fields = [
            'id',
            'question',
            'author_name',
            'is_accepted',
            'can_accept',
            'created_at',
        ]

    def get_author_name(self, obj):
        return obj.author.username

    def get_can_accept(self, obj):
        request = self.context.get('request')
        return (
            request is not None
            and request.user.is_authenticated
            and request.user.id == obj.question.author_id
        )






class CommentSerializer(serializers.ModelSerializer):
    author_name = serializers.SerializerMethodField()

    class Meta:
        model = Comment
        fields = [
            'id',
            'answer',
            'content',
            'author_name',
            'created_at',
        ]
        read_only_fields = [
            'id',
            'answer',
            'author_name',
            'created_at',
        ]

    def get_author_name(self, obj):
        return obj.author.username
