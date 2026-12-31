
from rest_framework import serializers
from .models import Post


class PostSerializer(serializers.ModelSerializer):
    author_name = serializers.SerializerMethodField()

    class Meta:
        model = Post
        fields = [
            'id',
            'author_name',
            'post_type',
            'title',
            'content',
            'created_at',
        ]
        read_only_fields = [
            'id',
            'author_name',
            'created_at',
        ]

    def get_author_name(self, obj):
        return obj.author.username
