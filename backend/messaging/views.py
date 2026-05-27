from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.contrib.auth import get_user_model

# Import MongoDB service layer
from .services import (
    get_or_create_conversation,
    send_message,
    fetch_messages,
    mark_conversation_read,
    list_user_conversations,
    get_last_message,
    count_unread_messages,
    set_conversation_status,
)

User = get_user_model()

def serialize_user(user):
    if not user:
        return None
    return {
        "id": user.id,
        "username": user.username,
        "full_name": f"{user.first_name} {user.last_name}".strip() or user.username,
        "avatar_url": user.avatar.url if hasattr(user, 'avatar') and user.avatar else None,
    }

def serialize_message(msg):
    if not msg:
        return None
    
    # Handle both MongoDB documents (dicts) and possible objects
    msg_id = str(msg["_id"]) if "_id" in msg else str(msg.get("id"))
    sender_id = msg.get("sender_id")
    receiver_id = msg.get("receiver_id")
    
    sender = User.objects.filter(id=sender_id).first()
    
    # Handle reply_to data extraction
    reply_to_data = None
    reply_to_id = msg.get("reply_to")
    if reply_to_id:
        from .services import get_message_service
        parent_msg = get_message_service(reply_to_id)
        if parent_msg:
            parent_sender = User.objects.filter(id=parent_msg.get("sender_id")).first()
            reply_to_data = {
                "id": str(parent_msg["_id"]),
                "content": parent_msg.get("content"),
                "is_deleted": parent_msg.get("is_deleted", False),
                "sender": serialize_user(parent_sender)
            }

    return {
        "id": msg_id,
        "conversation": str(msg.get("conversation_id")),
        "sender": serialize_user(sender),
        "content": msg.get("content"),
        "attachment": msg.get("attachment"),
        "reply_to": reply_to_data,
        "is_deleted": msg.get("is_deleted", False),
        "reactions": msg.get("reactions", {}),
        "delivered_at": msg.get("delivered_at").isoformat() if hasattr(msg.get("delivered_at"), 'isoformat') else msg.get("delivered_at"),
        "read_at": msg.get("read_at").isoformat() if hasattr(msg.get("read_at"), 'isoformat') else msg.get("read_at"),
        "created_at": msg.get("created_at").isoformat() if hasattr(msg.get("created_at"), 'isoformat') else msg.get("created_at"),
        "is_read": msg.get("read_at") is not None,
    }

class ConversationViewSet(viewsets.ViewSet):
    permission_classes = [permissions.IsAuthenticated]

    def list(self, request):
        """List all conversations for the authenticated user."""
        conversations = list_user_conversations(str(request.user.id))
        results = []
        for conv in conversations:
            conv_id = str(conv["_id"])
            participants_ids = conv.get("participants", [])
            other_user_id = next((pid for pid in participants_ids if pid != str(request.user.id)), None)
            if not other_user_id and len(participants_ids) == 2 and participants_ids[0] == participants_ids[1]:
                other_user_id = participants_ids[0]
            other_user = User.objects.filter(id=other_user_id).first() if other_user_id else None
            
            last_msg_doc = get_last_message(conv_id)
            unread_count = count_unread_messages(conv_id, str(request.user.id))
            
            results.append({
                "id": conv_id,
                "participants": participants_ids,
                "initiator_id": conv.get("initiator_id"),
                "status": conv.get("status", "pending"),
                "other_participant": serialize_user(other_user),
                "last_message": serialize_message(last_msg_doc) if last_msg_doc else None,
                "unread_count": unread_count,
                "created_at": conv.get("created_at").isoformat() if hasattr(conv.get("created_at"), 'isoformat') else conv.get("created_at"),
                "updated_at": conv.get("updated_at").isoformat() if hasattr(conv.get("updated_at"), 'isoformat') else conv.get("updated_at"),
            })
        return Response({"results": results})

    @action(detail=False, methods=['POST'])
    def get_or_create(self, request):
        """Get an existing conversation or create one between the current user and specified participant."""
        user_id = request.data.get('user_id')
        username = request.data.get('username')
        
        if username and username.startswith('@'):
            username = username[1:]

        try:
            if user_id:
                target_user = User.objects.get(id=user_id)
            elif username:
                target_user = User.objects.get(username=username)
            else:
                return Response({"error": "user_id or username is required"}, status=status.HTTP_400_BAD_REQUEST)
        except (User.DoesNotExist, ValueError):
            return Response({"error": "User not found or invalid ID"}, status=status.HTTP_404_NOT_FOUND)

        try:
            # Correctly pass user_a, user_b, and initiator_id
            conversation_id = get_or_create_conversation(
                str(request.user.id), 
                str(target_user.id), 
                str(request.user.id)
            )
            # Auto-accept self-conversations
            if target_user == request.user:
                set_conversation_status(conversation_id, "accepted")
            return Response({"id": conversation_id}, status=status.HTTP_200_OK)
        except Exception as e:
            print(f"Error creating conversation: {e}")
            return Response({"error": "Internal server error during initialization"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=True, methods=['POST'])
    def accept(self, request, pk=None):
        """Accept a conversation request."""
        # Use pk as conversation_id
        set_conversation_status(pk, "accepted")
        return Response({"status": "accepted"})

    @action(detail=True, methods=['POST'])
    def block(self, request, pk=None):
        """Block a conversation."""
        set_conversation_status(pk, "blocked")
        return Response({"status": "blocked"})

class DirectMessageViewSet(viewsets.ViewSet):
    permission_classes = [permissions.IsAuthenticated]

    def list(self, request):
        """List messages for a specific conversation."""
        conversation_id = request.query_params.get('conversation') or request.query_params.get('conversation_id')
        if not conversation_id:
            return Response({"error": "conversation id required"}, status=status.HTTP_400_BAD_REQUEST)
        
        # Verify user is a participant (optional but recommended)
        # For now, just fetch
        messages = fetch_messages(conversation_id)
        serialized_messages = [serialize_message(m) for m in messages]
        return Response(serialized_messages)

    @action(detail=False, methods=['POST'])
    def send(self, request):
        conversation_id = request.data.get('conversation_id')
        content = request.data.get('content')
        receiver_id = request.data.get('receiver_id')
        
        if not conversation_id or not content:
            return Response({"error": "conversation_id and content are required"}, status=status.HTTP_400_BAD_REQUEST)
            
        try:
            message_id = send_message(conversation_id, str(request.user.id), receiver_id, content)
            return Response({"message_id": message_id}, status=status.HTTP_201_CREATED)
        except Exception as e:
            print(f"ERROR in send_message: {str(e)}")
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=['POST'])
    def mark_read(self, request):
        conversation_id = request.data.get('conversation_id')
        if not conversation_id:
            return Response({"error": "conversation_id is required"}, status=status.HTTP_400_BAD_REQUEST)
        updated_count = mark_conversation_read(conversation_id, str(request.user.id))
        return Response({"status": "success", "updated_count": updated_count}, status=status.HTTP_200_OK)

    @action(detail=False, methods=['POST'])
    def upload(self, request):
        """Upload a file attachment for a messaging conversation. Returns the URL."""
        if 'file' not in request.FILES:
            return Response({"error": "No file uploaded"}, status=status.HTTP_400_BAD_REQUEST)
            
        file_obj = request.FILES['file']
        
        # Save file
        from django.core.files.storage import default_storage
        import uuid
        import os
        
        ext = os.path.splitext(file_obj.name)[1]
        filename = f"{uuid.uuid4()}{ext}"
        path = f"message_attachments/{filename}"
        
        saved_path = default_storage.save(path, file_obj)
        url = default_storage.url(saved_path)
        
        return Response({
            "url": url,
            "filename": file_obj.name
        }, status=status.HTTP_201_CREATED)
