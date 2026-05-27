from rest_framework import status, generics, permissions
from rest_framework.decorators import api_view, permission_classes, authentication_classes
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import authenticate
from django.contrib.auth import get_user_model
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_exempt
from allauth.socialaccount.models import SocialAccount
from allauth.socialaccount.providers.google.views import GoogleOAuth2Adapter
from allauth.socialaccount.providers.github.views import GitHubOAuth2Adapter
from dj_rest_auth.registration.views import SocialLoginView

from .serializers import (
    UserRegistrationSerializer,
    UserLoginSerializer,
    UserProfileSerializer,
    UserUpdateSerializer,
    UserWithSocialAccountsSerializer
)

User = get_user_model()


class RegisterView(generics.CreateAPIView):
    """
    User registration endpoint
    """
    queryset = User.objects.all()
    serializer_class = UserRegistrationSerializer
    permission_classes = [permissions.AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        # Generate JWT tokens
        refresh = RefreshToken.for_user(user)
        tokens = {
            'refresh': str(refresh),
            'access': str(refresh.access_token),
        }

        # Return user data with tokens
        user_data = UserProfileSerializer(user).data
        return Response({
            'user': user_data,
            'tokens': tokens,
            'message': 'User registered successfully'
        }, status=status.HTTP_201_CREATED)


class LoginView(APIView):
    """
    User login endpoint
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = UserLoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = authenticate(
            username=serializer.validated_data['username'],
            password=serializer.validated_data['password']
        )

        if user is None:
            return Response({
                'error': 'Invalid credentials'
            }, status=status.HTTP_401_UNAUTHORIZED)

        if not user.is_active:
            return Response({
                'error': 'Account is disabled'
            }, status=status.HTTP_401_UNAUTHORIZED)

        # Generate JWT tokens
        refresh = RefreshToken.for_user(user)
        tokens = {
            'refresh': str(refresh),
            'access': str(refresh.access_token),
        }

        # Update last login
        user.save(update_fields=['last_login'])

        # Return user data with tokens
        user_data = UserProfileSerializer(user).data
        return Response({
            'user': user_data,
            'tokens': tokens,
            'message': 'Login successful'
        })


class ProfileView(generics.RetrieveUpdateAPIView):
    """
    User profile retrieval and update endpoint
    """
    serializer_class = UserProfileSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return self.request.user

    def get_serializer_class(self):
        if self.request.method in ['PUT', 'PATCH']:
            return UserUpdateSerializer
        return UserProfileSerializer


class ProfileDetailView(generics.RetrieveAPIView):
    """
    Public user profile view (for viewing other users' profiles)
    """
    queryset = User.objects.all()
    serializer_class = UserWithSocialAccountsSerializer
    permission_classes = [permissions.AllowAny]
    lookup_field = 'username'


class LogoutView(APIView):
    """
    User logout endpoint (blacklist refresh token)
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        try:
            refresh_token = request.data.get('refresh_token')
            if refresh_token:
                token = RefreshToken(refresh_token)
                token.blacklist()
            return Response({
                'message': 'Successfully logged out'
            })
        except Exception as e:
            return Response({
                'error': 'Invalid token'
            }, status=status.HTTP_400_BAD_REQUEST)


class GoogleLoginView(SocialLoginView):
    """
    Google OAuth login endpoint
    """
    adapter_class = GoogleOAuth2Adapter
    callback_url = "http://localhost:3000/auth/google/callback"
    client_class = None

    def get_serializer(self, *args, **kwargs):
        serializer_class = self.get_serializer_class()
        kwargs['context'] = self.get_serializer_context()
        
        # Modify the data payload before initializing the serializer
        if 'data' in kwargs:
            data = kwargs['data'].copy()
            if 'id_token' in data and not data.get('access_token'):
                data['access_token'] = data['id_token']
            kwargs['data'] = data
            
        return serializer_class(*args, **kwargs)

    def get_response(self):
        refresh = RefreshToken.for_user(self.user)
        tokens = {
            'refresh': str(refresh),
            'access': str(refresh.access_token),
        }
        self.user.save(update_fields=['last_login'])
        user_data = UserProfileSerializer(self.user).data
        return Response({
            'user': user_data,
            'tokens': tokens,
            'message': 'Login successful'
        })


class GitHubLoginView(SocialLoginView):
    """
    GitHub OAuth login endpoint
    """
    adapter_class = GitHubOAuth2Adapter
    callback_url = "http://localhost:3000/auth/github/callback"
    client_class = None

    def get_response(self):
        refresh = RefreshToken.for_user(self.user)
        tokens = {
            'refresh': str(refresh),
            'access': str(refresh.access_token),
        }
        self.user.save(update_fields=['last_login'])
        user_data = UserProfileSerializer(self.user).data
        return Response({
            'user': user_data,
            'tokens': tokens,
            'message': 'Login successful'
        })


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def current_user(request):
    """
    Get current authenticated user information
    """
    serializer = UserWithSocialAccountsSerializer(request.user)
    return Response(serializer.data)


@api_view(['POST'])
@permission_classes([permissions.AllowAny])
@authentication_classes([])
def refresh_token(request):
    """
    Refresh access token using refresh token
    """
    try:
        refresh_token = request.data.get('refresh')
        if not refresh_token:
            return Response({
                'error': 'Refresh token is required'
            }, status=status.HTTP_400_BAD_REQUEST)

        token = RefreshToken(refresh_token)
        # Check if token is blacklisted
        if hasattr(token, 'check_blacklist') and token.check_blacklist():
            return Response({
                'error': 'Token is blacklisted'
            }, status=status.HTTP_401_UNAUTHORIZED)

        return Response({
            'access': str(token.access_token),
            'refresh': str(token)
        })
    except Exception as e:
        return Response({
            'error': 'Invalid refresh token'
        }, status=status.HTTP_401_UNAUTHORIZED)
