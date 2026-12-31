from django.contrib.auth import get_user_model
from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAdminUser, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ask.models import Answer, Comment, Question
from messaging.models import MessageReport
from opportunities.models import Opportunity
from shares.models import Post
from community.models import CampusEvent


class ManagementAccessView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response({'is_staff': request.user.is_staff, 'is_superuser': request.user.is_superuser})


class ModerationQueueView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        selected = request.query_params.get('type', 'all')
        allowed = {'all', 'questions', 'answers', 'comments', 'posts', 'opportunities', 'reports', 'events'}
        if selected not in allowed:
            return Response({'detail': 'Unknown moderation queue.'}, status=400)
        items = []
        if selected in ('all', 'questions'):
            for obj in Question.objects.filter(moderation_status='pending').select_related('author').order_by('-created_at')[:100]:
                items.append({'kind': 'questions', 'id': obj.pk, 'title': obj.title, 'body': obj.description, 'author': obj.author.username, 'created_at': obj.created_at, 'target_url': f'/ask/questions/{obj.pk}'})
        if selected in ('all', 'answers'):
            for obj in Answer.objects.filter(moderation_status='pending').select_related('author', 'question').order_by('-created_at')[:100]:
                items.append({'kind': 'answers', 'id': obj.pk, 'title': 'Answer to: ' + obj.question.title, 'body': obj.content, 'author': obj.author.username, 'created_at': obj.created_at, 'target_url': f'/ask/questions/{obj.question_id}'})
        if selected in ('all', 'comments'):
            for obj in Comment.objects.filter(moderation_status='pending').select_related('author', 'answer__question').order_by('-created_at')[:100]:
                items.append({'kind': 'comments', 'id': obj.pk, 'title': 'Comment on: ' + obj.answer.question.title, 'body': obj.content, 'author': obj.author.username, 'created_at': obj.created_at, 'target_url': f'/ask/questions/{obj.answer.question_id}'})
        if selected in ('all', 'posts'):
            for obj in Post.objects.filter(moderation_status='pending').select_related('author').order_by('-created_at')[:100]:
                items.append({'kind': 'posts', 'id': obj.pk, 'title': obj.title or obj.get_post_type_display(), 'body': obj.content, 'author': obj.author.username, 'created_at': obj.created_at, 'target_url': '/share'})
        if selected in ('all', 'opportunities'):
            for obj in Opportunity.objects.filter(moderation_status='pending').select_related('author').order_by('-created_at')[:100]:
                items.append({'kind': 'opportunities', 'id': obj.pk, 'title': obj.title, 'body': obj.description, 'author': obj.author.username, 'created_at': obj.created_at, 'target_url': '/opportunities', 'has_poster': bool(obj.poster_mime)})
        if selected in ('all', 'reports'):
            for obj in MessageReport.objects.filter(status='open').select_related('reporter', 'reported_user', 'message').order_by('-created_at')[:100]:
                items.append({'kind': 'reports', 'id': obj.pk, 'title': 'Message safety report', 'body': obj.details or obj.get_reason_display(), 'author': obj.reporter.username, 'reported_user': obj.reported_user.username, 'reason': obj.get_reason_display(), 'created_at': obj.created_at, 'target_url': f'/messages'})
        if selected in ('all', 'events'):
            for obj in CampusEvent.objects.filter(moderation_status='pending').select_related('author').order_by('-created_at')[:100]:
                items.append({'kind': 'events', 'id': obj.pk, 'title': obj.title, 'body': obj.description,
                              'author': obj.author.username, 'created_at': obj.created_at, 'target_url': '/events'})
        items.sort(key=lambda item: item['created_at'], reverse=True)
        for item in items:
            item['created_at'] = item['created_at'].isoformat()
        counts = {
            'questions': Question.objects.filter(moderation_status='pending').count(),
            'answers': Answer.objects.filter(moderation_status='pending').count(),
            'comments': Comment.objects.filter(moderation_status='pending').count(),
            'posts': Post.objects.filter(moderation_status='pending').count(),
            'opportunities': Opportunity.objects.filter(moderation_status='pending').count(),
            'reports': MessageReport.objects.filter(status='open').count(),
            'events': CampusEvent.objects.filter(moderation_status='pending').count(),
        }
        return Response({'results': items[:150], 'counts': counts})


class ModerateItemView(APIView):
    permission_classes = [IsAdminUser]
    models = {'questions': Question, 'answers': Answer, 'comments': Comment, 'posts': Post, 'opportunities': Opportunity, 'events': CampusEvent}

    def post(self, request, kind, item_id):
        action = request.data.get('action')
        if kind == 'reports':
            item = get_object_or_404(MessageReport, pk=item_id)
            if action not in ('reviewed', 'dismissed'):
                return Response({'detail': 'Action must be reviewed or dismissed.'}, status=400)
            item.status = action
            item.save(update_fields=['status'])
            return Response({'id': item.pk, 'status': item.status})
        model = self.models.get(kind)
        if model is None or action not in ('approve', 'reject'):
            return Response({'detail': 'Unsupported moderation action.'}, status=400)
        item = get_object_or_404(model, pk=item_id)
        item.moderation_status = 'approved' if action == 'approve' else 'rejected'
        item.save(update_fields=['moderation_status', 'updated_at']) if hasattr(item, 'updated_at') else item.save(update_fields=['moderation_status'])
        return Response({'id': item.pk, 'status': item.moderation_status})


class OwnerSummaryView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if not request.user.is_superuser:
            return Response({'detail': 'Owner access required.'}, status=status.HTTP_403_FORBIDDEN)
        User = get_user_model()
        return Response({
            'users': User.objects.count(),
            'pending_verifications': User.objects.filter(verification_status='pending').count(),
            'active_users': User.objects.filter(is_active=True).count(),
            'staff_users': User.objects.filter(is_staff=True).count(),
        })


class OwnerUsersView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if not request.user.is_superuser:
            return Response({'detail': 'Owner access required.'}, status=status.HTTP_403_FORBIDDEN)
        User = get_user_model()
        query = request.query_params.get('search', '').strip()[:100]
        users = User.objects.all().order_by('-date_joined')
        if query:
            users = users.filter(Q(username__icontains=query) | Q(email__icontains=query))
        return Response([{
            'id': user.pk,
            'username': user.username,
            'email': user.email,
            'user_type': user.user_type,
            'verification_status': user.verification_status,
            'is_active': user.is_active,
            'is_staff': user.is_staff,
            'is_superuser': user.is_superuser,
            'date_joined': user.date_joined,
        } for user in users[:200]])


class OwnerUserActionView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, user_id):
        if not request.user.is_superuser:
            return Response({'detail': 'Owner access required.'}, status=status.HTTP_403_FORBIDDEN)
        user = get_object_or_404(get_user_model(), pk=user_id)
        action = request.data.get('action')
        if action == 'verify':
            user.verification_status = 'verified'
        elif action == 'reject':
            user.verification_status = 'rejected'
        elif action in ('activate', 'deactivate'):
            if user.pk == request.user.pk and action == 'deactivate':
                return Response({'detail': 'You cannot deactivate your own account.'}, status=400)
            if user.is_superuser and action == 'deactivate':
                return Response({'detail': 'Another owner account cannot be deactivated here.'}, status=400)
            user.is_active = action == 'activate'
        else:
            return Response({'detail': 'Unsupported user action.'}, status=400)
        user.save(update_fields=['verification_status', 'is_active'])
        return Response({'id': user.pk, 'verification_status': user.verification_status, 'is_active': user.is_active})
