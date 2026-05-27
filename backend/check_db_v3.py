import os
import sys

# Add current dir to path to import config
sys.path.append(os.getcwd())

from config.mongo import db
from messaging.models_mongo import MESSAGE_COLLECTION, CONVERSATION_COLLECTION

print(f"DATABASE: {db.name}")
print(f"CONVERSATIONS COLL: {CONVERSATION_COLLECTION}")
print(f"MESSAGES COLL: {MESSAGE_COLLECTION}")
print(f"EXISTING COLLECTIONS: {db.list_collection_names()}")

print(f"\nCONV COUNT: {db[CONVERSATION_COLLECTION].count_documents({})}")
print(f"MSG COUNT: {db[MESSAGE_COLLECTION].count_documents({})}")

# Test insertion
test_res = db[MESSAGE_COLLECTION].insert_one({"test": True})
print(f"\nTEST INSERT RESULT ID: {test_res.inserted_id}")
print(f"MESSAGES COLL EXISTS NOW? {'messages' in db.list_collection_names()}")
db[MESSAGE_COLLECTION].delete_one({"_id": test_res.inserted_id})
