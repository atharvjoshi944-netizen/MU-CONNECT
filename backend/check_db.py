import os
from pymongo import MongoClient
from bson import ObjectId

MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017")
client = MongoClient(MONGO_URI)
db = client["muconnect"]

print("--- RECENT MESSAGES ---")
messages = list(db["messages"].find().sort("created_at", -1).limit(10))
for m in messages:
    print(f"ID: {m['_id']}, Conv: {m['conversation_id']}, Sender: {m['sender_id']}, Content: {m['content'][:30]}")

print("\n--- CONVERSATIONS ---")
convs = list(db["conversations"].find().limit(5))
for c in convs:
    print(f"ID: {c['_id']}, Participants: {c['participants']}, Status: {c['status']}")
