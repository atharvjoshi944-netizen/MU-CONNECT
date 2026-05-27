from datetime import datetime
from bson import ObjectId
from .models_mongo import (
    create_conversation,
    get_conversation_by_participants,
    get_conversation,
    create_message,
    list_messages,
    mark_messages_delivered,
    mark_messages_read,
    update_conversation_status,
    CONVERSATION_COLLECTION,
    MESSAGE_COLLECTION,
)
from config.mongo import db

def get_or_create_conversation(user_a_id, user_b_id, initiator_id):
    """Return existing conversation id or create a new one."""
    conv = get_conversation_by_participants(user_a_id, user_b_id)
    if conv:
        return str(conv["_id"])  # MongoDB ObjectId
    # Create new conversation
    return create_conversation([user_a_id, user_b_id], initiator_id)

def set_conversation_status(conversation_id, new_status):
    """Update conversation status (accepted, blocked)."""
    return update_conversation_status(conversation_id, new_status)

def send_message(conversation_id, sender_id, receiver_id, content, attachment=None, reply_to=None):
    """Create a message document and return its id."""
    return create_message(conversation_id, sender_id, receiver_id, content, attachment, reply_to)

def delete_message_service(msg_id):
    from .models_mongo import delete_message
    return delete_message(msg_id)

def react_message_service(msg_id, user_id, emoji):
    from .models_mongo import react_message
    return react_message(msg_id, user_id, emoji)

def get_message_service(msg_id):
    from .models_mongo import get_message
    return get_message(msg_id)

def fetch_messages(conversation_id, limit=50, offset=0):
    """Return a list of message documents for a conversation."""
    return list_messages(conversation_id, limit=limit, skip=offset)

def mark_conversation_delivered(conversation_id, receiver_id):
    """Mark all unread messages for receiver in a conversation as delivered."""
    return mark_messages_delivered(conversation_id, receiver_id)

def mark_conversation_read(conversation_id, receiver_id):
    """Mark all unread messages for receiver in a conversation as read."""
    return mark_messages_read(conversation_id, receiver_id)

def list_user_conversations(user_id):
    """Return all conversation documents for a user."""
    cursor = db[CONVERSATION_COLLECTION].find({"participants": user_id}).sort("updated_at", -1)
    return list(cursor)

def get_last_message(conversation_id):
    """Return the last message document for a conversation."""
    return db[MESSAGE_COLLECTION].find_one(
        {"conversation_id": ObjectId(conversation_id)},
        sort=[("created_at", -1)]
    )

def count_unread_messages(conversation_id, receiver_id):
    """Return the count of unread messages for a receiver in a conversation."""
    return db[MESSAGE_COLLECTION].count_documents({
        "conversation_id": ObjectId(conversation_id),
        "receiver_id": receiver_id,
        "read_at": None
    })
