
from django.urls import path
from .views import OpportunityListCreateView, PosterImageView, ClaimLatestPosterView

urlpatterns = [
    path('poster/claim/', ClaimLatestPosterView.as_view(), name='claim-latest-poster'),
    path('<int:pk>/poster/', PosterImageView.as_view(), name='opportunity-poster'),
    path(
        '',
        OpportunityListCreateView.as_view(),
        name='opportunity-list-create'
    ),
]
