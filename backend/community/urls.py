from django.urls import path
from .views import (SavedView, ReactionView, VoteView, MentorshipView, GroupView, GroupMembershipView,
                    GroupPostsView, EventView, EventRegistrationView, EventModerationView, PreferencesView)

urlpatterns = [
    path('saved/', SavedView.as_view()),
    path('reactions/', ReactionView.as_view()),
    path('votes/', VoteView.as_view()),
    path('mentorship/', MentorshipView.as_view()),
    path('mentorship/<int:pk>/', MentorshipView.as_view()),
    path('groups/', GroupView.as_view()),
    path('groups/<int:pk>/membership/', GroupMembershipView.as_view()),
    path('groups/<int:pk>/posts/', GroupPostsView.as_view()),
    path('events/', EventView.as_view()),
    path('events/<int:pk>/registration/', EventRegistrationView.as_view()),
    path('events/moderation/', EventModerationView.as_view()),
    path('events/moderation/<int:pk>/', EventModerationView.as_view()),
    path('preferences/', PreferencesView.as_view()),
]
