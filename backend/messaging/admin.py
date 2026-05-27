from django.contrib import admin
from messaging.models import Conversation, DirectMessage

@admin.register(Conversation)
class ConversationAdmin(admin.ModelAdmin):
    list_display = ('id', 'created_at', 'updated_at')
    list_filter = ('created_at',)

@admin.register(DirectMessage)
class DirectMessageAdmin(admin.ModelAdmin):
    list_display = ('sender', 'receiver', 'read_at', 'created_at')
    list_filter = ('read_at', 'created_at')
    search_fields = ('sender__username', 'receiver__username', 'content')
