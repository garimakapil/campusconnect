
from django.contrib import admin
from .models import Opportunity


@admin.register(Opportunity)
class OpportunityAdmin(admin.ModelAdmin):

    list_display = (
        'id',
        'title',
        'opportunity_type',
        'organization',
        'author',
        'deadline',
        'moderation_status',
        'created_at',
    )

    list_filter = (
        'opportunity_type',
        'moderation_status',
        'created_at',
    )

    search_fields = (
        'title',
        'organization',
        'description',
        'author__username',
    )

    readonly_fields = (
        'created_at',
        'updated_at',
    )

    ordering = ('-created_at',)

