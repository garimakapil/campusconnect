
from rest_framework import generics
from rest_framework.permissions import IsAuthenticated
from rest_framework.views import APIView
from rest_framework.response import Response
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from django.db import transaction
from community.models import PosterSeen

from .models import Opportunity
from .serializers import OpportunitySerializer


class OpportunityListCreateView(generics.ListCreateAPIView):
    serializer_class = OpportunitySerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Opportunity.objects.filter(
            moderation_status='approved'
        ).select_related('author').defer('poster_data').order_by('-created_at', '-id')

    def perform_create(self, serializer):
        serializer.save(
            author=self.request.user,
            moderation_status='pending'
        )


class PosterImageView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        item = get_object_or_404(Opportunity, pk=pk)
        if item.moderation_status != 'approved' and item.author_id != request.user.pk and not request.user.is_staff:
            return Response({'detail': 'Poster unavailable.'}, status=404)
        if not item.poster_data:
            return Response({'detail': 'Poster unavailable.'}, status=404)
        response = HttpResponse(bytes(item.poster_data), content_type='image/jpeg')
        response['Cache-Control'] = 'private, no-store'
        response['X-Content-Type-Options'] = 'nosniff'
        return response


class ClaimLatestPosterView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        # Only approved posters are visible. Claiming is atomic across devices.
        with transaction.atomic():
            item = Opportunity.objects.filter(moderation_status='approved').exclude(poster_mime='').only('id', 'title', 'opportunity_type').order_by('-created_at', '-id').first()
            if not item:
                return Response({'poster': None})
            _, created = PosterSeen.objects.get_or_create(user=request.user, opportunity=item)
        return Response({'poster': {'id': item.pk, 'title': item.title, 'type': item.opportunity_type} if created else None})
