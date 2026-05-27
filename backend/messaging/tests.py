import unittest
from unittest import mock
from mongomock import MongoClient as MockMongoClient
from django.test import TestCase

from backend.settings.mongo import db
from ..models_mongo import create_conversation, create_message, list_messages, mark_messages_read

class MongoMessagingTests(TestCase):
    def setUp(self):
        # Use mongomock for isolated DB
        self.mock_client = MockMongoClient()
        self.original_db = db
        # Patch the db used in models_mongo
        self.patcher = mock.patch('backend.messaging.models_mongo.db', self.mock_client["muconnect"])
        self.patcher.start()

    def tearDown(self):
        self.patcher.stop()
        db = self.original_db

    def test_conversation_creation_and_retrieval(self):
        conv_id = create_conversation(["user1", "user2"]) 
        self.assertIsNotNone(conv_id)
        conv = list(db["conversations"].find({"_id": conv_id}))
        self.assertEqual(len(conv), 1)

    def test_message_flow(self):
        conv_id = create_conversation(["user1", "user2"]) 
        msg_id = create_message(conv_id, "user1", "user2", "Hello")
        self.assertIsNotNone(msg_id)
        msgs = list_messages(conv_id)
        self.assertEqual(len(msgs), 1)
        updated = mark_messages_read(conv_id, "user2")
        self.assertEqual(updated, 1)
