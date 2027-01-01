"""
URL configuration for config project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.1/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import path, include
from rest_framework_simplejwt.views import (
    TokenRefreshView,
    TokenVerifyView,
)
from accounts.views import health_check, readiness_check
from accounts.token_views import LoginView

urlpatterns = [
    path('admin/', admin.site.urls),

    path('api/v1/health/', health_check),
    path('api/v1/ready/', readiness_check),

    path('api/v1/profile/', include('campus_profiles.urls')),

    path('api/v1/auth/login/', LoginView.as_view(), name='token_obtain_pair'),
    path('api/v1/auth/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('api/v1/auth/verify/', TokenVerifyView.as_view(), name='token_verify'),
    path('api/v1/ask/', include('ask.urls')),
    path('api/v1/share/', include('shares.urls')),
    path('api/v1/opportunities/', include('opportunities.urls')),
    path('api/v1/messages/', include('messaging.urls')),
    path('api/v1/notifications/', include('notifications.urls')),
    path('api/v1/explore/', include('explore.urls')),
    path('api/v1/management/', include('campus_management.urls')),
    path('api/v1/community/', include('community.urls')),
]
