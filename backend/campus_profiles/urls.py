
from django.urls import path
from .views import (
    MyProfileView,
    PublicProfilesListView,
    FollowUserView,
    SendConnectionRequestView,
    RespondToConnectionRequestView,
    IncomingConnectionRequestsView,
    PublicProfileDetailView,
    FollowersListView,
    FollowingListView,
    ConnectionsListView,
)

urlpatterns = [
    path('me/', MyProfileView.as_view(), name='my-profile'),

    path(
        'people/',
        PublicProfilesListView.as_view(),
        name='public-profiles'
    ),

    path(
        'people/<int:user_id>/follow/',
        FollowUserView.as_view(),
        name='follow-user'
    ),

    path(
        'people/<int:user_id>/connect/',
        SendConnectionRequestView.as_view(),
        name='send-connection-request'
    ),

    path(
        'connections/<int:connection_id>/respond/',
        RespondToConnectionRequestView.as_view(),
        name='respond-to-connection'
    ),
    path(
    'connections/requests/',
    IncomingConnectionRequestsView.as_view(),
    name='incoming-connection-requests'
    ),
    path(
    'people/<int:user_id>/',
    PublicProfileDetailView.as_view(),
    name='public-profile-detail'
    ),

    path('connections/followers/', FollowersListView.as_view(), name='followers-list'),
    path('connections/following/', FollowingListView.as_view(), name='following-list'),
    path('connections/accepted/', ConnectionsListView.as_view(), name='accepted-connections-list'),

]
