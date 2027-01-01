from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status

from .serializers import ProfileSerializer

from rest_framework import generics
from django.db.models import Q, Count, Exists, OuterRef, Subquery
from .serializers import PublicProfileSerializer

from django.shortcuts import get_object_or_404
from django.db import IntegrityError, transaction

from .models import Profile, Follow, Connection

class MyProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        profile, created = Profile.objects.get_or_create(
            user=request.user
        )

        serializer = ProfileSerializer(profile)
        return Response(serializer.data)

    def patch(self, request):
        profile, created = Profile.objects.get_or_create(
            user=request.user
        )

        serializer = ProfileSerializer(
            profile,
            data=request.data,
            partial=True
        )

        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


    
class PublicProfilesListView(generics.ListAPIView):
    serializer_class = PublicProfileSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        queryset = Profile.objects.filter(
            user__verification_status='verified'
        ).exclude(user=self.request.user).select_related('user')
        outgoing = Connection.objects.filter(requester=self.request.user, recipient_id=OuterRef('user_id'))
        incoming = Connection.objects.filter(requester_id=OuterRef('user_id'), recipient=self.request.user)
        queryset = queryset.annotate(
            qa_following=Exists(Follow.objects.filter(follower=self.request.user, following_id=OuterRef('user_id'))),
            qa_sent_status=Subquery(outgoing.values('status')[:1]),
            qa_received_status=Subquery(incoming.values('status')[:1]),
            qa_sent_id=Subquery(outgoing.values('id')[:1]),
            qa_received_id=Subquery(incoming.values('id')[:1]),
            qa_followers=Count('user__followers', distinct=True),
            qa_followed=Count('user__following', distinct=True),
            qa_sent_accepted=Count('user__sent_connections', filter=Q(user__sent_connections__status='accepted'), distinct=True),
            qa_received_accepted=Count('user__received_connections', filter=Q(user__received_connections__status='accepted'), distinct=True),
        )

        # Search by name, department, skills or company
        search = self.request.query_params.get('search')

        if search:
            queryset = queryset.filter(
                Q(user__username__icontains=search) |
                Q(department__icontains=search) |
                Q(skills__icontains=search) |
                Q(company__icontains=search) |
                Q(job_title__icontains=search)
            )

        # Filter by account type
        user_type = self.request.query_params.get('user_type')

        if user_type:
            queryset = queryset.filter(user__user_type=user_type)

        # Filter by department
        department = self.request.query_params.get('department')

        if department:
            queryset = queryset.filter(
                department__icontains=department
            )

        # Filter by graduation year
        graduation_year = self.request.query_params.get(
            'graduation_year'
        )

        if graduation_year:
            queryset = queryset.filter(
                graduation_year=graduation_year
            )

        return queryset.order_by('user__username')





class FollowUserView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, user_id):
        target = get_object_or_404(
            Profile,
            user_id=user_id,
            user__verification_status='verified'
        ).user

        if target == request.user:
            return Response(
                {'error': 'You cannot follow yourself.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        Follow.objects.get_or_create(
            follower=request.user,
            following=target
        )

        return Response(
            {'message': 'User followed successfully.'},
            status=status.HTTP_200_OK
        )

    def delete(self, request, user_id):
        Follow.objects.filter(
            follower=request.user,
            following_id=user_id
        ).delete()

        return Response(
            {'message': 'User unfollowed successfully.'},
            status=status.HTTP_200_OK
        )


class SendConnectionRequestView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, user_id):
        target = get_object_or_404(
            Profile,
            user_id=user_id,
            user__verification_status='verified'
        ).user

        if target == request.user:
            return Response(
                {'error': 'You cannot connect with yourself.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        existing = Connection.objects.filter(
            requester=request.user,
            recipient=target
        ).first()

        if existing:
            return Response(
                {'error': 'A connection request already exists.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        reverse_request = Connection.objects.filter(
            requester=target,
            recipient=request.user,
            status='pending'
        ).first()

        if reverse_request:
            return Response(
                {'error': 'This user has already sent you a request. Respond to that request instead.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        connection = Connection.objects.create(
            requester=request.user,
            recipient=target
        )

        return Response(
            {
                'message': 'Connection request sent.',
                'connection_id': connection.id
            },
            status=status.HTTP_201_CREATED
        )


class RespondToConnectionRequestView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, connection_id):
        connection = get_object_or_404(
            Connection,
            id=connection_id,
            recipient=request.user
        )

        if connection.status != 'pending':
            return Response(
                {'error': 'This request has already been processed.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        action = request.data.get('action')

        if action == 'accept':
            connection.status = 'accepted'
        elif action == 'reject':
            connection.status = 'rejected'
        else:
            return Response(
                {'error': 'Action must be accept or reject.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        connection.save(update_fields=['status', 'updated_at'])

        return Response(
            {'message': f'Connection request {connection.status}.'},
            status=status.HTTP_200_OK
        )




class IncomingConnectionRequestsView(generics.ListAPIView):
    permission_classes = [IsAuthenticated]

    def list(self, request, *args, **kwargs):
        connections = Connection.objects.filter(
            recipient=request.user,
            status='pending'
        ).select_related('requester')

        data = [
            {
                'id': connection.id,
                'user_id': connection.requester.id,
                'username': connection.requester.username,
                'user_type': connection.requester.user_type,
                'created_at': connection.created_at,
            }
            for connection in connections
        ]

        return Response(data)




class PublicProfileDetailView(generics.RetrieveAPIView):
    serializer_class = PublicProfileSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = 'user_id'

    def get_queryset(self):
        return Profile.objects.filter(
            user__verification_status='verified'
        ).select_related('user')


    


class FollowersListView(generics.ListAPIView):
    serializer_class = PublicProfileSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        follower_ids = Follow.objects.filter(
            following=self.request.user
        ).values_list('follower_id', flat=True)

        return Profile.objects.filter(
            user_id__in=follower_ids,
            user__verification_status='verified'
        ).select_related('user').order_by('user__username')


class FollowingListView(generics.ListAPIView):
    serializer_class = PublicProfileSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        following_ids = Follow.objects.filter(
            follower=self.request.user
        ).values_list('following_id', flat=True)

        return Profile.objects.filter(
            user_id__in=following_ids,
            user__verification_status='verified'
        ).select_related('user').order_by('user__username')


class ConnectionsListView(generics.ListAPIView):
    serializer_class = PublicProfileSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        connections = Connection.objects.filter(
            Q(requester=self.request.user, status='accepted') |
            Q(recipient=self.request.user, status='accepted')
        )

        other_user_ids = []

        for connection in connections:
            if connection.requester_id == self.request.user.id:
                other_user_ids.append(connection.recipient_id)
            else:
                other_user_ids.append(connection.requester_id)

        return Profile.objects.filter(
            user_id__in=other_user_ids,
            user__verification_status='verified'
        ).select_related('user').order_by('user__username')

