import sys, os
sys.path.append(os.path.abspath('.'))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')

import django
django.setup()

from config.mongo import db
from messaging.models_mongo import MESSAGE_COLLECTION

messages = list(db[MESSAGE_COLLECTION].find().sort('created_at', -1).limit(5))
for m in messages:
    print(f"Msg: {m.get('content')}, Att: {m.get('attachment')}")
