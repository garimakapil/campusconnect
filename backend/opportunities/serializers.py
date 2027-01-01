
from rest_framework import serializers
from .models import Opportunity
from io import BytesIO
from PIL import Image, UnidentifiedImageError


class OpportunitySerializer(serializers.ModelSerializer):
    author_name = serializers.SerializerMethodField()
    has_poster = serializers.SerializerMethodField()
    poster = serializers.FileField(write_only=True, required=False)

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
            'has_poster',
            'poster',
        ]
        read_only_fields = [
            'id',
            'author_name',
            'created_at',
        ]

    def get_author_name(self, obj):
        return obj.author.username

    def get_has_poster(self, obj):
        return bool(obj.poster_mime)

    def validate_poster(self, upload):
        if upload.size > 3 * 1024 * 1024:
            raise serializers.ValidationError('Poster must be at most 3 MB.')
        try:
            with Image.open(upload) as image:
                if image.format not in ('PNG', 'JPEG', 'WEBP') or image.width * image.height > 16_000_000:
                    raise ValueError('Unsupported image')
                image.load()
                output = BytesIO()
                image.convert('RGB').save(output, format='JPEG', quality=85, optimize=True)
                data = output.getvalue()
                if len(data) > 3 * 1024 * 1024:
                    raise ValueError('Image too large')
                return data
        except (OSError, ValueError, UnidentifiedImageError, Image.DecompressionBombError):
            raise serializers.ValidationError('Upload a valid PNG, JPEG or WebP image up to 16 megapixels.')

    def create(self, validated_data):
        poster = validated_data.pop('poster', None)
        if poster:
            validated_data.update(poster_data=poster, poster_mime='image/jpeg')
        return super().create(validated_data)
