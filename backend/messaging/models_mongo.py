from datetime import datetime
from bson import ObjectId
from config.mongo import db

# Collection names
CONVERSATION_COLLECTION = "conversations"
MESSAGE_COLLECTION = "messages"

def create_conversation(participant_ids, initiator_id):
    """Create a conversation document.
    participant_ids: list of user ObjectId strings.
    initiator_id: ID of the user who started the chat.
    Returns the inserted document's ObjectId.
    """
    doc = {
        "participants": participant_ids,
        "initiator_id": initiator_id,
        "status": "pending",  # pending, accepted, blocked
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow(),
    }
    result = db[CONVERSATION_COLLECTION].insert_one(doc)
    return str(result.inserted_id)

def update_conversation_status(conversation_id, new_status):
    """Update the status of a conversation."""
    db[CONVERSATION_COLLECTION].update_one(
        {"_id": ObjectId(conversation_id)},
        {"$set": {"status": new_status, "updated_at": datetime.utcnow()}}
    )

def get_conversation_by_participants(user_a_id, user_b_id):
    """Return the conversation document where both users are participants, or None."""
    query = {
        "$or": [
            {"participants": [user_a_id, user_b_id]},
            {"participants": [user_b_id, user_a_id]}
        ]
    }
    return db[CONVERSATION_COLLECTION].find_one(query)

def get_conversation(conversation_id):
    return db[CONVERSATION_COLLECTION].find_one({"_id": ObjectId(conversation_id)})

def get_message(msg_id):
    """Retrieve a single message by ID."""
    try:
        return db[MESSAGE_COLLECTION].find_one({"_id": ObjectId(msg_id)})
    except:
        return None

def create_message(conversation_id, sender_id, receiver_id, content, attachment=None, reply_to=None):
    doc = {
        "conversation_id": ObjectId(conversation_id),
        "sender_id": sender_id,
        "receiver_id": receiver_id,
        "content": content,
        "attachment": attachment,
        "reply_to": reply_to,
        "is_deleted": False,
        "reactions": {},
        "delivered_at": None,
        "read_at": None,
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow(),
    }
    result = db[MESSAGE_COLLECTION].insert_one(doc)
    return str(result.inserted_id)

def list_messages(conversation_id, limit=50, skip=0):
    cursor = db[MESSAGE_COLLECTION].find({"conversation_id": ObjectId(conversation_id)}).sort("created_at", 1).skip(skip).limit(limit)
    return list(cursor)

def delete_message(msg_id):
    """Soft delete a message."""
    db[MESSAGE_COLLECTION].update_one(
        {"_id": ObjectId(msg_id)},
        {"$set": {
            "is_deleted": True, 
            "content": "This message was deleted",
            "attachment": None,
            "updated_at": datetime.utcnow()
        }}
    )

def react_message(msg_id, user_id, emoji):
    """Add or update a reaction. If emoji is empty string, remove it."""
    if emoji:
        db[MESSAGE_COLLECTION].update_one(
            {"_id": ObjectId(msg_id)},
            {"$set": {f"reactions.{user_id}": emoji, "updated_at": datetime.utcnow()}}
        )
    else:
        db[MESSAGE_COLLECTION].update_one(
            {"_id": ObjectId(msg_id)},
            {"$unset": {f"reactions.{user_id}": ""}}
        )


def mark_messages_delivered(conversation_id, receiver_id):
    """Mark all messages for receiver in a conversation as delivered."""
    result = db[MESSAGE_COLLECTION].update_many(
        {
            "conversation_id": ObjectId(conversation_id),
            "receiver_id": receiver_id,
            "delivered_at": None,
        },
        {"$set": {"delivered_at": datetime.utcnow()}}
    )
    return result.modified_count

def mark_messages_read(conversation_id, receiver_id):
    result = db[MESSAGE_COLLECTION].update_many(
        {
            "conversation_id": ObjectId(conversation_id),
            "receiver_id": receiver_id,
            "read_at": None,
        },
        {"$set": {"read_at": datetime.utcnow()}}
    )
    return result.modified_count
