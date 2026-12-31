from django.urls import path
from .views import ExploreSearchView

urlpatterns = [path('', ExploreSearchView.as_view(), name='explore-search')]
