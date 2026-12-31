
from rest_framework import serializers
from .models import Opportunity


class OpportunitySerializer(serializers.ModelSerializer):
    author_name = serializers.SerializerMethodField()

    class Meta:
        model = Opportunity
        fields = [
            'id',
            'title',
            'opportunity_type',
            'organization',
            'description',
            'application_url',
            'deadline',
            'author_name',
            'created_at',
        ]
        read_only_fields = [
            'id',
            'author_name',
            'created_at',
        ]

    def get_author_name(self, obj):
        return obj.author.username
