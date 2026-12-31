from django.urls import path
from .views import ManagementAccessView, ModerateItemView, ModerationQueueView, OwnerSummaryView, OwnerUserActionView, OwnerUsersView

urlpatterns = [
    path('access/', ManagementAccessView.as_view(), name='management-access'),
    path('moderation/queue/', ModerationQueueView.as_view(), name='moderation-queue'),
    path('moderation/items/<str:kind>/<int:item_id>/', ModerateItemView.as_view(), name='moderate-item'),
    path('owner/summary/', OwnerSummaryView.as_view(), name='owner-summary'),
    path('owner/users/', OwnerUsersView.as_view(), name='owner-users'),
    path('owner/users/<int:user_id>/action/', OwnerUserActionView.as_view(), name='owner-user-action'),
]
