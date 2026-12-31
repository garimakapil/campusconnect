
from django.contrib import admin
from .models import Post


@admin.register(Post)
class PostAdmin(admin.ModelAdmin):
    list_display = (
        'id',
        'title',
        'author',
        'post_type',
        'moderation_status',
        'created_at',
    )

    list_filter = (
        'post_type',
        'moderation_status',
        'created_at',
    )

    search_fields = (
        'title',
        'content',
        'author__username',
    )

    readonly_fields = (
        'created_at',
        'updated_at',
    )

    ordering = ('-created_at',)
