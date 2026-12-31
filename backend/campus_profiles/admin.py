from django.contrib import admin
from .models import Profile,Follow, Connection


@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    list_display = (
        'user',
        'department',
        'batch_year',
        'graduation_year',
        'company',
    )

    search_fields = (
        'user__username',
        'user__email',
        'company',
        'department',
    )






@admin.register(Follow)
class FollowAdmin(admin.ModelAdmin):
    list_display = ('id', 'follower', 'following', 'created_at')
    search_fields = ('follower__username', 'following__username')
    ordering = ('-created_at',)


@admin.register(Connection)
class ConnectionAdmin(admin.ModelAdmin):
    list_display = (
        'id',
        'requester',
        'recipient',
        'status',
        'created_at',
    )
    list_filter = ('status', 'created_at')
    search_fields = (
        'requester__username',
        'recipient__username',
    )
    ordering = ('-created_at',)
