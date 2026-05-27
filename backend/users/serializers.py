from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from allauth.socialaccount.models import SocialAccount

User = get_user_model()


class UserRegistrationSerializer(serializers.ModelSerializer):
    """
    Serializer for user registration
    """
    password = serializers.CharField(
        write_only=True,
        required=True,
        validators=[validate_password]
    )
    password_confirm = serializers.CharField(write_only=True, required=True)

    class Meta:
        model = User
        fields = [
            'username', 'email', 'password', 'password_confirm',
            'first_name', 'last_name', 'bio', 'interests'
        ]
        extra_kwargs = {
            'email': {'required': True},
            'first_name': {'required': False},
            'last_name': {'required': False},
        }

    def validate(self, attrs):
        if attrs['password'] != attrs['password_confirm']:
            raise serializers.ValidationError({
                "password_confirm": "Password fields didn't match."
            })

        # Check if username or email already exists
        if User.objects.filter(username=attrs['username']).exists():
            raise serializers.ValidationError({
                "username": "A user with this username already exists."
            })

        if User.objects.filter(email=attrs['email']).exists():
            raise serializers.ValidationError({
                "email": "A user with this email already exists."
            })

        return attrs

    def create(self, validated_data):
        validated_data.pop('password_confirm')
        user = User.objects.create_user(**validated_data)
        return user


class UserLoginSerializer(serializers.Serializer):
    """
    Serializer for user login
    """
    username = serializers.CharField(required=True)
    password = serializers.CharField(required=True, write_only=True)


class UserProfileSerializer(serializers.ModelSerializer):
    """
    Serializer for user profile information
    """
    full_name = serializers.ReadOnlyField()
    avatar_url = serializers.SerializerMethodField()
    question_count = serializers.SerializerMethodField()
    answer_count = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'first_name', 'last_name', 'full_name',
            'avatar', 'avatar_url', 'bio', 'interests', 'is_verified',
            'date_joined', 'last_login', 'question_count', 'answer_count'
        ]
        read_only_fields = ['id', 'date_joined', 'last_login', 'is_verified', 'question_count', 'answer_count']

    def get_avatar_url(self, obj):
        if obj.avatar:
            try:
                return obj.avatar.url
            except ValueError:
                pass
                
        # Fallback to social account avatar (Google)
        social_account = SocialAccount.objects.filter(user=obj, provider='google').first()
        if social_account and 'picture' in social_account.extra_data:
            return social_account.extra_data['picture']
            
        return None

    def get_question_count(self, obj):
        from questions.models import Question
        return Question.objects.filter(author=obj).count()
        
    def get_answer_count(self, obj):
        from questions.models import Answer
        return Answer.objects.filter(author=obj).count()


class UserUpdateSerializer(serializers.ModelSerializer):
    """
    Serializer for updating user profile
    """
    current_password = serializers.CharField(write_only=True, required=False)
    new_password = serializers.CharField(
        write_only=True,
        required=False,
        validators=[validate_password]
    )
    avatar_url = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'username', 'email', 'first_name', 'last_name',
            'avatar', 'avatar_url', 'bio', 'interests', 'current_password', 'new_password'
        ]

    def get_avatar_url(self, obj):
        if obj.avatar:
            try:
                return obj.avatar.url
            except ValueError:
                pass
        return None

    def validate(self, attrs):
        user = self.instance

        # If changing password, require current password
        if 'new_password' in attrs:
            if not attrs.get('current_password'):
                raise serializers.ValidationError({
                    "current_password": "Current password is required to set a new password."
                })

            if not user.check_password(attrs['current_password']):
                raise serializers.ValidationError({
                    "current_password": "Current password is incorrect."
                })

        # Check username uniqueness (excluding current user)
        if 'username' in attrs and attrs['username'] != user.username:
            if User.objects.filter(username=attrs['username']).exists():
                raise serializers.ValidationError({
                    "username": "A user with this username already exists."
                })

        # Check email uniqueness (excluding current user)
        if 'email' in attrs and attrs['email'] != user.email:
            if User.objects.filter(email=attrs['email']).exists():
                raise serializers.ValidationError({
                    "email": "A user with this email already exists."
                })

        return attrs

    def update(self, instance, validated_data):
        # Handle password change
        new_password = validated_data.pop('new_password', None)
        current_password = validated_data.pop('current_password', None)

        # Update other fields
        for attr, value in validated_data.items():
            setattr(instance, attr, value)

        if new_password:
            instance.set_password(new_password)

        instance.save()
        return instance


class UserWithSocialAccountsSerializer(serializers.ModelSerializer):
    """
    Serializer for user profile with social accounts information
    """
    full_name = serializers.ReadOnlyField()
    avatar_url = serializers.SerializerMethodField()
    social_accounts = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'first_name', 'last_name', 'full_name',
            'avatar', 'avatar_url', 'bio', 'interests', 'is_verified',
            'date_joined', 'last_login', 'social_accounts', 'question_count', 'answer_count'
        ]
        read_only_fields = ['id', 'date_joined', 'last_login', 'is_verified', 'social_accounts', 'question_count', 'answer_count']

    def get_avatar_url(self, obj):
        if obj.avatar:
            return obj.avatar.url
        return None

    def get_social_accounts(self, obj):
        social_accounts = SocialAccount.objects.filter(user=obj)
        return [
            {
                'provider': acc.provider,
                'display_name': acc.display_name,
                'uid': acc.uid,
            }
            for acc in social_accounts
        ]


class SocialAccountSerializer(serializers.ModelSerializer):
    """
    Serializer for social account information
    """
    provider_name = serializers.CharField(source='get_provider_display')

    class Meta:
        model = SocialAccount
        fields = ['provider', 'provider_name', 'uid', 'date_joined']


class UserWithSocialAccountsSerializer(UserProfileSerializer):
    """
    Extended user serializer that includes social accounts
    """
    social_accounts = SocialAccountSerializer(many=True, read_only=True)

    class Meta(UserProfileSerializer.Meta):
        fields = UserProfileSerializer.Meta.fields + ['social_accounts']