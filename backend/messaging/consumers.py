import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from django.contrib.auth import get_user_model
from .services import get_conversation, send_message
from rest_framework_simplejwt.tokens import AccessToken
import logging

logger = logging.getLogger(__name__)
User = get_user_model()

# Track globally connected users (for single-instance dev server)
connected_users = set()

class ChatConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        # Accept connection first, then authenticate
        await self.accept()

    async def disconnect(self, close_code):
        # Leave user group
        if hasattr(self, 'user_group_name'):
            await self.channel_layer.group_discard(
                self.user_group_name,
                self.channel_name
            )
            
            # Update presence status
            if hasattr(self, 'user'):
                user_id_str = str(self.user.id)
                if user_id_str in connected_users:
                    connected_users.remove(user_id_str)
                    # Notify others that this user is offline
                    await self.broadcast_user_status(user_id_str, 'offline')

    async def receive(self, text_data):
        data = json.loads(text_data)
        data_type = data.get('type')
        
        # Handle Authentication
        if data_type == 'authenticate':
            token = data.get('token')
            user = await self.get_user_from_token(token)
            if user:
                self.user = user
                user_id_str = str(self.user.id)
                self.user_group_name = f'user_{user_id_str}'
                
                # Join user group
                await self.channel_layer.group_add(
                    self.user_group_name,
                    self.channel_name
                )
                
                # Update presence status
                connected_users.add(user_id_str)
                
                await self.send(text_data=json.dumps({
                    'type': 'authenticated',
                    'status': 'success',
                    'user_id': self.user.id,
                    'online_users': list(connected_users) # Send currently online users
                }))
                
                # Notify others that this user is online
                await self.broadcast_user_status(user_id_str, 'online')
            else:
                await self.close(code=4001) # Unauthorized
            return

        if not hasattr(self, 'user'):
            return # Ignore messages if not authenticated

        # Handle sending message
        if data_type == 'chat_message':
            message = data.get('message')
            conversation_id = data.get('conversation_id')
            receiver_id = data.get('receiver_id')
            reply_to = data.get('reply_to')
            attachment = data.get('attachment')
            
            # Save message to database
            msg_id = await self.save_message(conversation_id, message, receiver_id, reply_to, attachment)
            if not msg_id:
                return
            
            reply_to_data = await self.get_reply_to_data(reply_to)

            # Notify receiver via their user group
            await self.channel_layer.group_send(
                f'user_{receiver_id}',
                {
                    'type': 'new_message_notification',
                    'message': message,
                    'sender_id': self.user.id,
                    'receiver_id': receiver_id,
                    'conversation_id': conversation_id,
                    'msg_id': msg_id,
                    'reply_to_data': reply_to_data,
                    'attachment': attachment,
                    'created_at': datetime.utcnow().isoformat()
                }
            )
            
            # Also notify sender (this consumer) to confirm delivery to server (Sent status)
            await self.send(text_data=json.dumps({
                'type': 'message_sent_confirm',
                'msg_id': msg_id,
                'conversation_id': conversation_id,
                'reply_to_data': reply_to_data,
                'attachment': attachment
            }))

        # Handle message deletion (unsend)
        elif data_type == 'delete_message':
            msg_id = data.get('msg_id')
            conversation_id = data.get('conversation_id')
            receiver_id = data.get('receiver_id')
            
            await self.delete_message_async(msg_id)
            
            payload = {
                'type': 'message_deleted_update',
                'msg_id': msg_id,
                'conversation_id': conversation_id
            }
            # Notify receiver
            await self.channel_layer.group_send(f'user_{receiver_id}', payload)
            # Notify sender
            await self.send(text_data=json.dumps(payload))

        # Handle message reactions
        elif data_type == 'react_message':
            msg_id = data.get('msg_id')
            conversation_id = data.get('conversation_id')
            receiver_id = data.get('receiver_id')
            emoji = data.get('emoji')
            
            await self.react_message_async(msg_id, str(self.user.id), emoji)
            
            payload = {
                'type': 'message_reaction_update',
                'msg_id': msg_id,
                'conversation_id': conversation_id,
                'user_id': str(self.user.id),
                'emoji': emoji
            }
            # Notify receiver
            await self.channel_layer.group_send(f'user_{receiver_id}', payload)
            # Notify sender
            await self.send(text_data=json.dumps(payload))

        # Handle typing indicator
        elif data_type == 'typing':
            conversation_id = data.get('conversation_id')
            receiver_id = data.get('receiver_id')
            is_typing = data.get('is_typing')
            
            await self.channel_layer.group_send(
                f'user_{receiver_id}',
                {
                    'type': 'typing_status_update',
                    'conversation_id': conversation_id,
                    'sender_id': self.user.id,
                    'is_typing': is_typing
                }
            )

        # Handle message delivered acknowledgement
        elif data_type == 'acknowledge_delivery':
            msg_id = data.get('msg_id')
            conversation_id = data.get('conversation_id')
            sender_id = data.get('sender_id') # User who sent the message
            
            await self.mark_delivered(msg_id)
            
            # Notify sender that it's delivered
            await self.channel_layer.group_send(
                f'user_{sender_id}',
                {
                    'type': 'message_status_update',
                    'msg_id': msg_id,
                    'conversation_id': conversation_id,
                    'status': 'delivered'
                }
            )

        # Handle mark as read
        elif data_type == 'mark_read':
            conversation_id = data.get('conversation_id')
            other_user_id = data.get('other_user_id')
            
            await self.mark_read(conversation_id)
            
            # Notify the other user that their messages are read
            await self.channel_layer.group_send(
                f'user_{other_user_id}',
                {
                    'type': 'conversation_read_update',
                    'conversation_id': conversation_id,
                    'reader_id': self.user.id
                }
            )

        # Handle WebRTC Signaling routes
        elif data_type in ['call_offer', 'call_answer', 'call_ice_candidate', 'call_end', 'call_reject']:
            receiver_id = data.get('receiver_id')
            data['sender_id'] = self.user.id
            if receiver_id:
                await self.channel_layer.group_send(
                    f'user_{receiver_id}',
                    {
                        'type': 'webrtc_signal',
                        'payload': data
                    }
                )

    async def broadcast_user_status(self, user_id, status):
        """Notify all relevant users about status change."""
        # Simple approach: Broadcast to all users in the user's conversations
        conversation_partners = await self.get_conversation_partners(user_id)
        for partner_id in conversation_partners:
            await self.channel_layer.group_send(
                f'user_{partner_id}',
                {
                    'type': 'user_status_broadcast',
                    'user_id': user_id,
                    'status': status
                }
            )

    @database_sync_to_async
    def get_conversation_partners(self, user_id):
        from .services import list_user_conversations
        conversations = list_user_conversations(user_id)
        partners = set()
        for conv in conversations:
            for pid in conv.get('participants', []):
                if pid != str(user_id):
                    partners.add(pid)
        return list(partners)

    # Receive notification from user group
    async def new_message_notification(self, event):
        await self.send(text_data=json.dumps({
            'type': 'new_message',
            'message': event['message'],
            'sender_id': event['sender_id'],
            'receiver_id': event['receiver_id'],
            'conversation_id': event['conversation_id'],
            'msg_id': event['msg_id'],
            'reply_to': event.get('reply_to_data'),
            'attachment': event.get('attachment'),
            'created_at': event['created_at']
        }))

    async def message_deleted_update(self, event):
        await self.send(text_data=json.dumps({
            'type': 'message_deleted',
            'msg_id': event['msg_id'],
            'conversation_id': event['conversation_id']
        }))
        
    async def message_reaction_update(self, event):
        await self.send(text_data=json.dumps({
            'type': 'message_reaction',
            'msg_id': event['msg_id'],
            'conversation_id': event['conversation_id'],
            'user_id': event['user_id'],
            'emoji': event['emoji']
        }))

    async def user_status_broadcast(self, event):
        await self.send(text_data=json.dumps({
            'type': 'user_status',
            'user_id': event['user_id'],
            'status': event['status']
        }))

    async def typing_status_update(self, event):
        await self.send(text_data=json.dumps({
            'type': 'typing',
            'conversation_id': event['conversation_id'],
            'user_id': event['sender_id'],
            'is_typing': event['is_typing']
        }))

    async def message_status_update(self, event):
        await self.send(text_data=json.dumps({
            'type': 'message_status_update',
            'msg_id': event['msg_id'],
            'conversation_id': event['conversation_id'],
            'status': event['status']
        }))

    async def conversation_read_update(self, event):
        await self.send(text_data=json.dumps({
            'type': 'conversation_read_update',
            'conversation_id': event['conversation_id'],
            'reader_id': event['reader_id']
        }))

    async def webrtc_signal(self, event):
        """Pass the entire payload to the receiver client."""
        await self.send(text_data=json.dumps(event['payload']))

    @database_sync_to_async
    def get_user_from_token(self, token_string):
        try:
            from rest_framework_simplejwt.tokens import AccessToken
            access_token = AccessToken(token_string)
            user = User.objects.get(id=access_token['user_id'])
            return user
        except Exception as e:
            logger.error(f"WebSocket auth error: {e}")
            return None

    @database_sync_to_async
    def get_reply_to_data(self, reply_to_id):
        if not reply_to_id: return None
        from .services import get_message_service
        parent_msg = get_message_service(reply_to_id)
        if parent_msg:
            parent_sender = User.objects.filter(id=parent_msg.get("sender_id")).first()
            return {
                "id": str(parent_msg["_id"]),
                "content": parent_msg.get("content"),
                "is_deleted": parent_msg.get("is_deleted", False),
                "sender": {"id": parent_sender.id, "username": parent_sender.username, "full_name": parent_sender.get_full_name()} if parent_sender else None
            }
        return None

    @database_sync_to_async
    def save_message(self, conversation_id, content, receiver_id, reply_to=None, attachment=None):
        try:
            # Create message via service
            from .services import send_message
            from datetime import datetime
            return send_message(conversation_id, str(self.user.id), str(receiver_id), content, attachment=attachment, reply_to=reply_to)
        except Exception as e:
            logger.error(f"Message save error: {e}")
            return None

    @database_sync_to_async
    def delete_message_async(self, msg_id):
        from .services import delete_message_service
        delete_message_service(msg_id)
        
    @database_sync_to_async
    def react_message_async(self, msg_id, user_id, emoji):
        from .services import react_message_service
        react_message_service(msg_id, user_id, emoji)

    @database_sync_to_async
    def mark_delivered(self, msg_id):
        # Update delivered_at in MongoDB
        from config.mongo import db
        from .models_mongo import MESSAGE_COLLECTION
        from bson import ObjectId
        from datetime import datetime
        db[MESSAGE_COLLECTION].update_one(
            {"_id": ObjectId(msg_id)},
            {"$set": {"delivered_at": datetime.utcnow()}}
        )

    @database_sync_to_async
    def mark_read(self, conversation_id):
        from .services import mark_conversation_read
        mark_conversation_read(conversation_id, str(self.user.id))
