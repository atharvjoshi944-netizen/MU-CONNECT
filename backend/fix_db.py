import sys, os
sys.path.append(os.path.abspath('.'))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')

import django
django.setup()

from config.mongo import db
from messaging.models_mongo import MESSAGE_COLLECTION

# Delete all corrupted messages where content is empty AND attachment is null
result = db[MESSAGE_COLLECTION].delete_many({"content": "", "attachment": None})
print(f"Deleted {result.deleted_count} broken empty messages.")
