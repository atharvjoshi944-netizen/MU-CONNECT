from django.urls import path
from . import views

app_name = 'users'

urlpatterns = [
    # Authentication endpoints
    path('register/', views.RegisterView.as_view(), name='register'),
    path('login/', views.LoginView.as_view(), name='login'),
    path('logout/', views.LogoutView.as_view(), name='logout'),
    path('token/refresh/', views.refresh_token, name='token_refresh'),

    # Profile endpoints
    path('profile/', views.ProfileView.as_view(), name='profile'),
    path('profile/<str:username>/', views.ProfileDetailView.as_view(), name='profile_detail'),
    path('me/', views.current_user, name='current_user'),

    # OAuth endpoints
    path('google/', views.GoogleLoginView.as_view(), name='google_login'),
    path('github/', views.GitHubLoginView.as_view(), name='github_login'),
]