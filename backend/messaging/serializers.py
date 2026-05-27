from rest_framework import serializers
from .models import Conversation, DirectMessage
from users.serializers import UserProfileSerializer
from django.contrib.auth import get_user_model

User = get_user_model()

class DirectMessageSerializer(serializers.ModelSerializer):
    sender = UserProfileSerializer(read_only=True)
    receiver = UserProfileSerializer(read_only=True)
    sender_id = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.all(), source='sender', write_only=True
    )
    receiver_id = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.all(), source='receiver', write_only=True
    )

    class Meta:
        model = DirectMessage
        fields = [
            'id', 'conversation', 'sender', 'sender_id', 'receiver', 'receiver_id',
            'content', 'attachment', 'read_at', 'created_at', 'updated_at', 'is_read'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at', 'is_read']


class ConversationSerializer(serializers.ModelSerializer):
    participants = UserProfileSerializer(many=True, read_only=True)
    other_participant = serializers.SerializerMethodField()
    last_message = serializers.SerializerMethodField()
    unread_count = serializers.SerializerMethodField()

    class Meta:
        model = Conversation
        fields = [
            'id', 'participants', 'created_at', 'updated_at', 
            'other_participant', 'last_message', 'unread_count'
        ]

    def get_other_participant(self, obj):
        request = self.context.get('request')
        if request and hasattr(request, 'user'):
            other_user = obj.other_participant(request.user)
            if other_user:
                return UserProfileSerializer(other_user, context=self.context).data
        return None

    def get_last_message(self, obj):
        last_msg = obj.messages.order_by('-created_at').first()
        if last_msg:
            return DirectMessageSerializer(last_msg, context=self.context).data
        return None

    def get_unread_count(self, obj):
        request = self.context.get('request')
        if request and hasattr(request, 'user'):
            return obj.messages.filter(receiver=request.user, read_at__isnull=True).count()
        return 0
