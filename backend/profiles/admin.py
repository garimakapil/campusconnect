from django.contrib import admin
from .models import Profile


@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'college', 'course', 'branch', 'graduation_year')
    search_fields = ('user__username', 'college', 'course')