import os
import sys
from datetime import datetime
from bson import ObjectId

# Add current dir to path
sys.path.append(os.getcwd())

from config.mongo import db
from messaging.services import send_message, fetch_messages

# Test parameters
conv_id = "69c652c02d365dff7e22253b" # Case from subagent
sender_id = "1"
receiver_id = "6"
content = "Integration Test Message"

print(f"--- TESTING INTEGRATION for Conv: {conv_id} ---")

# 1. Send
try:
    msg_id = send_message(conv_id, sender_id, receiver_id, content)
    print(f"Sent message. Received ID: {msg_id}")
except Exception as e:
    print(f"FAILED to send: {e}")
    sys.exit(1)

# 2. Fetch
try:
    messages = fetch_messages(conv_id)
    print(f"Fetched {len(messages)} messages.")
    for m in messages:
        if str(m['_id']) == msg_id:
            print(f"SUCCESS: Found our message: {m['content']}")
except Exception as e:
    print(f"FAILED to fetch: {e}")

# Cleanup (optional)
# db["messages"].delete_one({"_id": ObjectId(msg_id)})
