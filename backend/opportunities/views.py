
from rest_framework import generics
from rest_framework.permissions import IsAuthenticated

from .models import Opportunity
from .serializers import OpportunitySerializer


class OpportunityListCreateView(generics.ListCreateAPIView):
    serializer_class = OpportunitySerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Opportunity.objects.filter(
            moderation_status='approved'
        ).select_related('author').order_by('-created_at')

    def perform_create(self, serializer):
        serializer.save(
            author=self.request.user,
            moderation_status='pending'
        )
