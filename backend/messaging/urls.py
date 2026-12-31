from django.urls import path
from .views import ConversationListCreateView, ConversationMessagesView, MessageReportView, UserBlockView

urlpatterns = [
    path('conversations/', ConversationListCreateView.as_view(), name='conversation-list-create'),
    path('conversations/<int:conversation_id>/messages/', ConversationMessagesView.as_view(), name='conversation-messages'),
    path('users/<int:user_id>/block/', UserBlockView.as_view(), name='user-block'),
    path('reports/', MessageReportView.as_view(), name='message-report'),
]
