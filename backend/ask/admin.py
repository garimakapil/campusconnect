
from django.contrib import admin
from .models import Question
from .models import Question, Answer, Comment


@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin):
    list_display = (
        'title',
        'author',
        'category',
        'is_anonymous',
        'moderation_status',
        'created_at',
    )

    list_filter = (
        'category',
        'moderation_status',
        'is_anonymous',
    )

    search_fields = (
        'title',
        'description',
        'tags',
    )

    readonly_fields = (
        'created_at',
        'updated_at',
    )
    
@admin.register(Answer)
class AnswerAdmin(admin.ModelAdmin):
    list_display = (
        'id',
        'question',
        'author',
        'moderation_status',
        'is_accepted',
        'created_at',
    )

    list_filter = (
        'moderation_status',
        'is_accepted',
    )

    search_fields = (
        'content',
        'author__username',
        'question__title',
    )

    readonly_fields = (
        'created_at',
        'updated_at',
    )


@admin.register(Comment)
class CommentAdmin(admin.ModelAdmin):
    list_display = (
        'id',
        'answer',
        'author',
        'moderation_status',
        'created_at',
    )

    list_filter = ('moderation_status',)

    search_fields = (
        'content',
        'author__username',
    )

    readonly_fields = (
        'created_at',
        'updated_at',
    )

