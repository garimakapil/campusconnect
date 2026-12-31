
from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import User


@admin.register(User)
class CampusConnectUserAdmin(UserAdmin):

    list_display = (
        'username',
        'email',
        'user_type',
        'verification_status',
        'is_staff',
    )

    list_filter = (
        'user_type',
        'verification_status',
        'is_staff',
    )

    search_fields = (
        'username',
        'email',
    )

    fieldsets = UserAdmin.fieldsets + (
        ('CampusConnect Details', {
            'fields': ('user_type', 'verification_status'),
        }),
    )

    add_fieldsets = UserAdmin.add_fieldsets + (
        ('CampusConnect Details', {
            'fields': ('email', 'user_type', 'verification_status'),
        }),
    )

