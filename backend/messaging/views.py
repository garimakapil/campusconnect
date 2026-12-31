from django.contrib.auth import get_user_model
from django.db import IntegrityError, transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from campus_profiles.models import Connection
from .models import Conversation, Message, MessageReport, UserBlock
from .serializers import ConversationSerializer, MessageSerializer


def accepted_connection(user_a, user_b):
    return Connection.objects.filter(status='accepted').filter(
        Q(requester=user_a, recipient=user_b) | Q(requester=user_b, recipient=user_a)
    ).exists()


def blocked_either_way(user_a, user_b):
    return UserBlock.objects.filter(
        Q(blocker=user_a, blocked=user_b) | Q(blocker=user_b, blocked=user_a)
    ).exists()


def conversation_for_user(conversation_id, user):
    return get_object_or_404(
        Conversation.objects.select_related('participant_one', 'participant_two'),
        Q(participant_one=user) | Q(participant_two=user),
        pk=conversation_id,
    )


class ConversationListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        conversations = Conversation.objects.filter(
            Q(participant_one=request.user) | Q(participant_two=request.user)
        ).select_related('participant_one', 'participant_two').prefetch_related('messages')
        return Response(ConversationSerializer(conversations, many=True, context={'request': request}).data)

    def post(self, request):
        user_id = request.data.get('user_id')
        if not user_id:
            return Response({'detail': 'user_id is required.'}, status=status.HTTP_400_BAD_REQUEST)
        if str(user_id) == str(request.user.pk):
            return Response({'detail': 'You cannot start a conversation with yourself.'}, status=status.HTTP_400_BAD_REQUEST)
        other_user = get_object_or_404(get_user_model(), pk=user_id, verification_status='verified')
        if not accepted_connection(request.user, other_user):
            return Response({'detail': 'You can message accepted connections only.'}, status=status.HTTP_403_FORBIDDEN)
        if blocked_either_way(request.user, other_user):
            return Response({'detail': 'Messaging is unavailable because one user has blocked the other.'}, status=status.HTTP_403_FORBIDDEN)
        first, second = sorted((request.user, other_user), key=lambda user: user.pk)
        try:
            with transaction.atomic():
                conversation, created = Conversation.objects.get_or_create(participant_one=first, participant_two=second)
        except IntegrityError:
            conversation = Conversation.objects.get(participant_one=first, participant_two=second)
            created = False
        return Response(
            ConversationSerializer(conversation, context={'request': request}).data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class ConversationMessagesView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, conversation_id):
        conversation = conversation_for_user(conversation_id, request.user)
        messages = conversation.messages.select_related('sender').all()
        return Response(MessageSerializer(messages, many=True).data)

    def post(self, request, conversation_id):
        conversation = conversation_for_user(conversation_id, request.user)
        other_user = conversation.other_participant(request.user)
        if not accepted_connection(request.user, other_user):
            return Response({'detail': 'Messaging is available between accepted connections only.'}, status=status.HTTP_403_FORBIDDEN)
        if blocked_either_way(request.user, other_user):
            return Response({'detail': 'Messaging is unavailable because one user has blocked the other.'}, status=status.HTTP_403_FORBIDDEN)
        body = request.data.get('body', '')
        if not isinstance(body, str) or not body.strip():
            return Response({'body': ['Enter a message.']}, status=status.HTTP_400_BAD_REQUEST)
        if len(body) > 5000:
            return Response({'body': ['Messages must be 5000 characters or fewer.']}, status=status.HTTP_400_BAD_REQUEST)
        message = Message.objects.create(conversation=conversation, sender=request.user, body=body.strip())
        conversation.save(update_fields=['updated_at'])
        return Response(MessageSerializer(message).data, status=status.HTTP_201_CREATED)


class UserBlockView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, user_id):
        other_user = get_object_or_404(get_user_model(), pk=user_id, verification_status='verified')
        if other_user.pk == request.user.pk:
            return Response({'detail': 'You cannot block yourself.'}, status=status.HTTP_400_BAD_REQUEST)
        UserBlock.objects.get_or_create(blocker=request.user, blocked=other_user)
        return Response({'blocked': True}, status=status.HTTP_200_OK)

    def delete(self, request, user_id):
        UserBlock.objects.filter(blocker=request.user, blocked_id=user_id).delete()
        return Response({'blocked': False}, status=status.HTTP_200_OK)


class MessageReportView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        user_id = request.data.get('user_id')
        reason = request.data.get('reason')
        details = request.data.get('details', '')
        message_id = request.data.get('message_id')
        if reason not in dict(MessageReport.REASON_CHOICES):
            return Response({'reason': ['Choose a valid report reason.']}, status=status.HTTP_400_BAD_REQUEST)
        if not isinstance(details, str) or len(details) > 2000:
            return Response({'details': ['Details must be 2000 characters or fewer.']}, status=status.HTTP_400_BAD_REQUEST)
        other_user = get_object_or_404(get_user_model(), pk=user_id, verification_status='verified')
        if other_user.pk == request.user.pk:
            return Response({'detail': 'You cannot report yourself.'}, status=status.HTTP_400_BAD_REQUEST)
        if not accepted_connection(request.user, other_user):
            return Response({'detail': 'You can report users you have messaged as accepted connections.'}, status=status.HTTP_403_FORBIDDEN)
        message = None
        if message_id:
            message = get_object_or_404(Message.objects.select_related('conversation'), pk=message_id)
            if not message.conversation.includes(request.user) or message.sender_id != other_user.pk:
                return Response({'detail': 'That message does not belong to this report.'}, status=status.HTTP_400_BAD_REQUEST)
        report = MessageReport.objects.create(
            reporter=request.user,
            reported_user=other_user,
            message=message,
            reason=reason,
            details=details.strip(),
        )
        return Response({'id': report.pk, 'status': report.status}, status=status.HTTP_201_CREATED)
