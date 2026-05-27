from django.urls import path, include
from rest_framework.routers import DefaultRouter
from drf_spectacular.views import SpectacularAPIView, SpectacularRedocView, SpectacularSwaggerView

app_name = 'api'

# API v1 routes
v1_urlpatterns = [
    # Authentication endpoints
    path('auth/', include('users.urls')),

    # Questions endpoints (Phase 3)
    path('questions/', include('questions.urls')),

    # Messages endpoints (Phase 4)
    path('messages/', include('messaging.urls')),
]

urlpatterns = [
    # API documentation
    path('schema/', SpectacularAPIView.as_view(), name='schema'),
    path('docs/', SpectacularSwaggerView.as_view(url_name='api:schema'), name='swagger-ui'),
    path('redoc/', SpectacularRedocView.as_view(url_name='api:schema'), name='redoc'),

    # API versions
    path('v1/', include(v1_urlpatterns)),
]
