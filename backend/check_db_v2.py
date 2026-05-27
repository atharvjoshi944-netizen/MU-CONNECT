import os
from pymongo import MongoClient

MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017")
client = MongoClient(MONGO_URI)
db = client["muconnect"]

print("--- COLLECTIONS ---")
print(db.list_collection_names())

for coll in db.list_collection_names():
    print(f"\n--- {coll} (count: {db[coll].count_documents({})}) ---")
    docs = list(db[coll].find().limit(2))
    for d in docs:
        print(d)
