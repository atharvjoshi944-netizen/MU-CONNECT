from pymongo import MongoClient
from bson import ObjectId

client = MongoClient("mongodb://localhost:27017")
db = client["muconnect"]

# Find self-conversations (where both participants are the same)
convs = list(db["conversations"].find())
for c in convs:
    p = c.get("participants", [])
    if len(p) == 2 and p[0] == p[1] and c.get("status") != "accepted":
        cid = c["_id"]
        db["conversations"].update_one(
            {"_id": cid},
            {"$set": {"status": "accepted"}}
        )
        print(f"Fixed self-conversation {cid} -> accepted")

print("Done")
