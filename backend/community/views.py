from django.contrib.auth import get_user_model
from django.db import IntegrityError, transaction
from django.db.models import Count, Exists, OuterRef
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import serializers, status
from rest_framework.permissions import IsAdminUser, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from ask.models import Question, Answer
from shares.models import Post
from opportunities.models import Opportunity
from notifications.services import create_notification
from .models import SavedItem, Reaction, Vote, Mentorship, Group, GroupPost, CampusEvent, Preferences
from .serializers import SavedInput, ReactionInput, PreferencesSerializer, GroupSerializer, EventSerializer

TARGETS = {
    'question': (Question, '/ask/questions/'),
    'answer': (Answer, None),
    'post': (Post, '/share#post-'),
    'opportunity': (Opportunity, '/opportunities#opportunity-'),
}


def target(kind, pk):
    model, _ = TARGETS[kind]
    query = model.objects.filter(pk=pk, moderation_status='approved')
    if kind == 'opportunity':
        query = query.defer('poster_data')
    if kind == 'answer':
        query = query.filter(question__moderation_status='approved')
    return get_object_or_404(query)


class SavedView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        items = list(SavedItem.objects.filter(user=request.user).order_by('-created_at'))
        objects = {}
        for kind, (model, _) in TARGETS.items():
            ids = [item.object_id for item in items if item.kind == kind]
            if not ids:
                continue
            query = model.objects.filter(pk__in=ids, moderation_status='approved')
            if kind == 'opportunity':
                query = query.defer('poster_data')
            if kind == 'answer':
                query = query.filter(question__moderation_status='approved')
            objects[kind] = query.in_bulk()
        result = []
        for item in items:
            obj = objects.get(item.kind, {}).get(item.object_id)
            prefix = TARGETS.get(item.kind, (None, None))[1]
            if obj and prefix:
                result.append({'kind': item.kind, 'object_id': item.object_id, 'stage': item.stage,
                               'title': obj.title or 'Community post', 'href': prefix + str(obj.pk)})
        return Response(result)

    def post(self, request):
        data = SavedInput(data=request.data)
        data.is_valid(raise_exception=True)
        values = data.validated_data
        target(values['kind'], values['object_id'])
        item, _ = SavedItem.objects.update_or_create(user=request.user, kind=values['kind'],
            object_id=values['object_id'], defaults={'stage': values['stage']})
        return Response({'stage': item.stage})

    def delete(self, request):
        data = SavedInput(data=request.data)
        data.is_valid(raise_exception=True)
        SavedItem.objects.filter(user=request.user, kind=data.validated_data['kind'],
                                 object_id=data.validated_data['object_id']).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class ReactionView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        kind = request.query_params.get('kind')
        try:
            pk = int(request.query_params.get('object_id', ''))
        except ValueError:
            raise serializers.ValidationError('Invalid target.')
        if kind not in dict(Reaction.TARGETS):
            raise serializers.ValidationError('Invalid target.')
        target(kind, pk)
        rows = Reaction.objects.filter(kind=kind, object_id=pk)
        return Response({'counts': dict(rows.values('value').annotate(count=Count('id')).values_list('value', 'count')),
                         'mine': rows.filter(user=request.user).values_list('value', flat=True).first()})

    def post(self, request):
        data = ReactionInput(data=request.data)
        data.is_valid(raise_exception=True)
        kind, pk, value = (data.validated_data[k] for k in ('kind', 'object_id', 'value'))
        target(kind, pk)
        if value is None:
            Reaction.objects.filter(user=request.user, kind=kind, object_id=pk).delete()
        else:
            Reaction.objects.update_or_create(user=request.user, kind=kind, object_id=pk, defaults={'value': value})
        return Response({'mine': value})


class VoteView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        kind = request.query_params.get('kind')
        try:
            pk = int(request.query_params.get('object_id', ''))
        except ValueError:
            raise serializers.ValidationError('Invalid target.')
        if kind not in ('question', 'answer'):
            raise serializers.ValidationError('Invalid target.')
        target(kind, pk)
        votes = Vote.objects.filter(kind=kind, object_id=pk)
        return Response({'up': votes.filter(direction=1).count(), 'down': votes.filter(direction=-1).count(),
                         'mine': votes.filter(user=request.user).values_list('direction', flat=True).first()})

    def post(self, request):
        class Input(serializers.Serializer):
            kind = serializers.ChoiceField(choices=Vote._meta.get_field('kind').choices)
            object_id = serializers.IntegerField(min_value=1)
            direction = serializers.ChoiceField(choices=[-1, 1], allow_null=True)
        data = Input(data=request.data)
        data.is_valid(raise_exception=True)
        kind, pk, direction = (data.validated_data[k] for k in ('kind', 'object_id', 'direction'))
        target(kind, pk)
        if direction is None:
            Vote.objects.filter(user=request.user, kind=kind, object_id=pk).delete()
        else:
            Vote.objects.update_or_create(user=request.user, kind=kind, object_id=pk, defaults={'direction': int(direction)})
        return Response({'mine': direction})


class MentorshipView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        from django.db.models import Q
        rows = Mentorship.objects.filter(Q(requester=request.user) | Q(mentor=request.user)).select_related('requester', 'mentor')
        return Response([{'id': x.pk, 'requester': x.requester.username, 'mentor': x.mentor.username,
                          'requester_id': x.requester_id, 'mentor_id': x.mentor_id,
                          'is_mentor': x.mentor_id == request.user.pk,
                          'goal': x.goal, 'status': x.status} for x in rows])

    def post(self, request):
        class Input(serializers.Serializer):
            mentor_id = serializers.IntegerField(min_value=1)
            goal = serializers.CharField(max_length=2000)
        data = Input(data=request.data)
        data.is_valid(raise_exception=True)
        mentor = get_object_or_404(get_user_model(), pk=data.validated_data['mentor_id'],
            user_type__in=['alumni', 'faculty'], verification_status='verified', is_active=True)
        if mentor.pk == request.user.pk or request.user.user_type != 'student':
            raise serializers.ValidationError('Students can request an alumni or faculty mentor.')
        row, created = Mentorship.objects.get_or_create(requester=request.user, mentor=mentor,
            defaults={'goal': data.validated_data['goal']})
        if not created:
            if row.status in ('closed', 'declined'):
                row.goal = data.validated_data['goal']
                row.status = 'pending'
                row.save(update_fields=['goal', 'status'])
            else:
                return Response({'detail': 'A request already exists for this mentor.'}, status=409)
        create_notification(mentor, request.user, 'mentorship', 'New mentorship request', '/mentorship')
        return Response({'id': row.pk}, status=201)

    def patch(self, request, pk):
        row = get_object_or_404(Mentorship, pk=pk)
        action = request.data.get('status')
        allowed = (row.mentor_id == request.user.pk and row.status == 'pending' and action in ('accepted', 'declined')) or (
            request.user.pk in (row.mentor_id, row.requester_id) and row.status in ('pending', 'accepted') and action == 'closed')
        if not allowed:
            return Response({'detail': 'This transition is not allowed.'}, status=403)
        row.status = action
        row.save(update_fields=['status'])
        other = row.requester if row.mentor_id == request.user.pk else row.mentor
        create_notification(other, request.user, 'mentorship', 'Mentorship request updated', '/mentorship')
        return Response({'status': row.status})


class GroupView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        membership = Group.members.through.objects.filter(group_id=OuterRef('pk'), user_id=request.user.pk)
        rows = Group.objects.annotate(member_count=Count('members'), qa_joined=Exists(membership)).order_by('name')
        return Response(GroupSerializer(rows, many=True, context={'request': request}).data)

    def post(self, request):
        serializer = GroupSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        group = serializer.save(creator=request.user)
        group.members.add(request.user)
        return Response({'id': group.pk}, status=201)


class GroupMembershipView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        group = get_object_or_404(Group, pk=pk)
        action = request.data.get('action')
        if action == 'join':
            group.members.add(request.user)
        elif action == 'leave':
            group.members.remove(request.user)
        else:
            raise serializers.ValidationError('Choose join or leave.')
        return Response({'joined': action == 'join'})


class GroupPostsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        group = get_object_or_404(Group, pk=pk)
        return Response([{'id': x.pk, 'content': x.content, 'author': x.author.username, 'created_at': x.created_at}
                         for x in group.posts.select_related('author').order_by('-created_at')[:100]])

    def post(self, request, pk):
        group = get_object_or_404(Group, pk=pk)
        if not group.members.filter(pk=request.user.pk).exists():
            return Response({'detail': 'Join the group to post.'}, status=403)
        content = serializers.CharField(max_length=5000).run_validation(request.data.get('content'))
        item = GroupPost.objects.create(group=group, author=request.user, content=content)
        return Response({'id': item.pk}, status=201)


class EventView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        attendance = CampusEvent.attendees.through.objects.filter(campusevent_id=OuterRef('pk'), user_id=request.user.pk)
        rows = CampusEvent.objects.filter(moderation_status='approved').annotate(
            attendee_count=Count('attendees'), qa_registered=Exists(attendance)).order_by('starts_at')
        return Response(EventSerializer(rows, many=True, context={'request': request}).data)

    def post(self, request):
        serializer = EventSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        item = serializer.save(author=request.user)
        return Response({'id': item.pk, 'status': 'pending'}, status=201)


class EventRegistrationView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        event = get_object_or_404(CampusEvent, pk=pk, moderation_status='approved')
        action = request.data.get('action')
        if action == 'register':
            if event.starts_at <= timezone.now():
                return Response({'detail': 'This event has already started.'}, status=400)
            event.attendees.add(request.user)
        elif action == 'cancel':
            event.attendees.remove(request.user)
        else:
            raise serializers.ValidationError('Choose register or cancel.')
        return Response({'registered': action == 'register'})


class EventModerationView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        return Response([{'id': x.pk, 'title': x.title, 'description': x.description}
                         for x in CampusEvent.objects.filter(moderation_status='pending')])

    def post(self, request, pk):
        item = get_object_or_404(CampusEvent, pk=pk, moderation_status='pending')
        action = request.data.get('action')
        if action not in ('approve', 'reject'):
            raise serializers.ValidationError('Choose approve or reject.')
        item.moderation_status = 'approved' if action == 'approve' else 'rejected'
        item.save(update_fields=['moderation_status'])
        return Response({'status': item.moderation_status})


class PreferencesView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        obj, _ = Preferences.objects.get_or_create(user=request.user)
        return Response(PreferencesSerializer(obj).data)

    def patch(self, request):
        obj, _ = Preferences.objects.get_or_create(user=request.user)
        serializer = PreferencesSerializer(obj, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)
