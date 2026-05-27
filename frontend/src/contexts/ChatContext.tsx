import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { useAuth } from './AuthContext';
import api from '../services/api';

export interface ChatMessage {
  id: string | number;
  conversation: string | number;
  sender: {
    id: number;
    username: string;
    full_name: string;
    avatar_url: string | null;
  };
  receiver: {
    id: number;
    username: string;
  };
  content: string;
  attachment: string | null;
  reply_to?: {
    id: string | number;
    content: string;
    is_deleted: boolean;
    sender: any;
  } | null;
  is_deleted?: boolean;
  reactions?: Record<string, string>;
  created_at: string;
  delivered_at: string | null;
  read_at: string | null;
  is_read: boolean;
}

export interface Conversation {
  id: string | number;
  participants: any[];
  initiator_id?: string;
  status: 'pending' | 'accepted' | 'blocked';
  other_participant: any;
  last_message: ChatMessage | null;
  unread_count: number;
  created_at: string;
  updated_at: string;
}

interface ChatContextType {
  conversations: Conversation[];
  activeConversation: Conversation | null;
  activeConversationId: string | number | null;
  messages: ChatMessage[];
  replyingToMessage: ChatMessage | null;
  setReplyingToMessage: (msg: ChatMessage | null) => void;
  setActiveConversationId: (id: string | number | null) => void;
  sendMessage: (content: string, receiverId: number, replyToId?: string | number | null, attachmentUrl?: string) => void;
  deleteMessage: (msgId: string | number) => void;
  reactToMessage: (msgId: string | number, emoji: string) => void;
  markAsRead: (conversationId: string | number) => void;
  sendTypingStatus: (isTyping: boolean) => void;
  onlineUsers: Set<string | number>;
  typingUsers: Record<string | number, string[]>;
  isLoading: boolean;
  isConnected: boolean;
  refreshConversations: () => Promise<void>;
  incomingCallSignal: any | null;
  setIncomingCallSignal: (signal: any | null) => void;
  sendCallSignal: (payload: any) => void;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
};

export const ChatProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, tokens } = useAuth();
  const token = tokens?.access;
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | number | null>(null);
  const activeConversationIdRef = useRef(activeConversationId);

  useEffect(() => {
    activeConversationIdRef.current = activeConversationId;
  }, [activeConversationId]);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [replyingToMessage, setReplyingToMessage] = useState<ChatMessage | null>(null);
  const [onlineUsers, setOnlineUsers] = useState<Set<string | number>>(new Set());
  const [typingUsers, setTypingUsers] = useState<Record<string | number, string[]>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [incomingCallSignal, setIncomingCallSignal] = useState<any | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  const activeConversation = conversations.find(c => c.id === activeConversationId) || null;

  // Fetch initial conversations
  const refreshConversations = async () => {
    if (!user) return;
    try {
      setIsLoading(true);
      const res = await api.getConversations();
      setConversations(res.results);
      if (res.results.length > 0 && !activeConversationId) {
        setActiveConversationId(res.results[0].id);
      }
    } catch (err) {
      console.error('Failed to fetch conversations:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshConversations();
  }, [user]);

  // Fetch messages when active conversation changes
  useEffect(() => {
    if (!activeConversationId) return;

    const fetchMessages = async () => {
      try {
        const res = await api.getMessages(activeConversationId);
        // Assuming the API returns paginated results, we just take results for now
        setMessages(res.results || res);
      } catch (err) {
        console.error('Failed to fetch messages:', err);
      }
    };
    fetchMessages();
  }, [activeConversationId]);

  // Handle WebSocket Connection
  useEffect(() => {
    if (!token || !user) {
      if (wsRef.current) {
        wsRef.current.close();
      }
      return;
    }

    let reconnectTimeoutId: NodeJS.Timeout;
    let reconnectAttempts = 0;
    const MAX_RECONNECT_ATTEMPTS = 5;

    const connectWebSocket = () => {
      // Connect to Global WebSocket
      const wsUrl = process.env.REACT_APP_WS_URL || 'ws://localhost:8000';
      const ws = new WebSocket(`${wsUrl}/ws/chat/`);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('Chat WebSocket connected');
        reconnectAttempts = 0;
        // Authenticate
        ws.send(JSON.stringify({
          type: 'authenticate',
          token: token
        }));
      };

      ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      if (data.type === 'authenticated') {
        setIsConnected(true);
        if (data.online_users) {
          setOnlineUsers(new Set(data.online_users.map(String)));
        }
        return;
      }

      if (data.type === 'user_status') {
        setOnlineUsers(prev => {
          const next = new Set(prev);
          if (data.status === 'online') next.add(String(data.user_id));
          else next.delete(String(data.user_id));
          return next;
        });
      }

      else if (data.type === 'typing') {
        setTypingUsers(prev => {
          const cid = String(data.conversation_id);
          const uid = String(data.user_id);
          const current = prev[cid] || [];
          if (data.is_typing) {
            if (!current.includes(uid)) return { ...prev, [cid]: [...current, uid] };
          } else {
            return { ...prev, [cid]: current.filter(id => id !== uid) };
          }
          return prev;
        });
      }

      else if (data.type === 'new_message') {
        const newMessage: ChatMessage = {
          id: data.msg_id,
          conversation: data.conversation_id,
          content: data.message,
          attachment: data.attachment || null,
          created_at: data.created_at || new Date().toISOString(),
          delivered_at: data.delivered_at || null,
          read_at: data.read_at || null,
          is_read: false,
          reply_to: data.reply_to || null,
          is_deleted: false,
          reactions: {},
          sender: { 
            id: data.sender_id, 
            username: data.sender_id === user?.id ? (user?.username || '') : 'User', // Simplified, will be updated by refresh
            full_name: data.sender_id === user?.id ? (user?.full_name || '') : '',
            avatar_url: null
          },
          receiver: {
             id: data.receiver_id,
             username: ''
          }
        };

        // If this is for the active conversation, add to messages
        if (String(data.conversation_id) === String(activeConversationIdRef.current)) {
          setMessages(prev => {
            if (prev.find(m => String(m.id) === String(data.msg_id))) return prev;
            return [...prev, newMessage];
          });
          
          // Send acknowledgement back to server that we received it (Delivered)
          if (data.sender_id !== user.id) {
            ws.send(JSON.stringify({
              type: 'acknowledge_delivery',
              msg_id: data.msg_id,
              conversation_id: data.conversation_id,
              sender_id: data.sender_id
            }));
          }
        }

        // Update conversations list
        setConversations(prev => {
          const exists = prev.find(c => String(c.id) === String(data.conversation_id));
          if (!exists) {
            // If new conversation, we might need to refresh the whole list
            refreshConversations();
            return prev;
          }
          return prev.map(c => 
            String(c.id) === String(data.conversation_id) 
              ? { 
                  ...c, 
                  last_message: newMessage, 
                  unread_count: String(c.id) !== String(activeConversationIdRef.current) && data.sender_id !== user.id 
                    ? c.unread_count + 1 
                    : c.unread_count 
                } 
              : c
          );
        });
      }

      else if (data.type === 'message_status_update') {
        // Update a specific message status (delivered/read)
        if (String(data.conversation_id) === String(activeConversationIdRef.current)) {
          setMessages(prev => prev.map(m => 
            String(m.id) === String(data.msg_id) 
              ? { ...m, is_read: data.status === 'read' } // Simplified for now
              : m
          ));
        }
      }

      else if (data.type === 'conversation_read_update') {
        if (String(data.conversation_id) === String(activeConversationIdRef.current)) {
          setMessages(prev => prev.map(m => 
            m.sender.id === user.id ? { ...m, is_read: true } : m
          ));
        }
      }
      else if (data.type === 'message_deleted') {
        if (String(data.conversation_id) === String(activeConversationIdRef.current)) {
          setMessages(prev => prev.map(m => 
            String(m.id) === String(data.msg_id) ? { ...m, is_deleted: true, content: 'This message was deleted' } : m
          ));
        }
      }

      else if (data.type === 'message_reaction') {
        if (String(data.conversation_id) === String(activeConversationIdRef.current)) {
          setMessages(prev => prev.map(m => {
            if (String(m.id) === String(data.msg_id)) {
              const newReactions = { ...(m.reactions || {}) };
              if (data.emoji) newReactions[data.user_id] = data.emoji;
              else delete newReactions[data.user_id];
              return { ...m, reactions: newReactions };
            }
            return m;
          }));
        }
      }

      // Route WebRTC signals to the frontend context
      else if (['call_offer', 'call_answer', 'call_ice_candidate', 'call_end', 'call_reject'].includes(data.type)) {
        setIncomingCallSignal(data);
      }

    };

      ws.onclose = () => {
        console.log('Chat WebSocket disconnected');
        setIsConnected(false);
        
        if (reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
          const timeout = Math.min(1000 * Math.pow(2, reconnectAttempts), 10000);
          reconnectAttempts++;
          console.log(`Attempting reconnect in ${timeout}ms...`);
          reconnectTimeoutId = setTimeout(connectWebSocket, timeout);
        }
      };
    };

    connectWebSocket();

    return () => {
      clearTimeout(reconnectTimeoutId);
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close();
      }
    };
  }, [token, user]);

  const sendMessage = async (content: string, receiverId: number, replyToId?: string | number | null, attachmentUrl?: string) => {
    if (!activeConversationId || !user) return;

    // Use WebSocket for real-time delivery
    if (wsRef.current && isConnected) {
      wsRef.current.send(JSON.stringify({
        type: 'chat_message',
        message: content,
        conversation_id: activeConversationId,
        receiver_id: receiverId,
        reply_to: replyToId || null,
        attachment: attachmentUrl || null
      }));
      
      // Optimistic Update
      const tempId = Date.now();
      const newMessage: ChatMessage = {
        id: tempId,
        conversation: activeConversationId,
        content,
        attachment: attachmentUrl || null,
        reply_to: replyingToMessage ? {
          id: replyingToMessage.id,
          content: replyingToMessage.content,
          is_deleted: replyingToMessage.is_deleted || false,
          sender: replyingToMessage.sender
        } : null,
        is_deleted: false,
        reactions: {},
        created_at: new Date().toISOString(),
        delivered_at: null,
        read_at: null,
        is_read: false,
        sender: { 
          id: user.id, 
          username: user.username, 
          full_name: user.full_name, 
          avatar_url: user.avatar_url || null 
        },
        receiver: {
          id: receiverId,
          username: activeConversation?.other_participant?.username || 'User'
        }
      };
      
      setMessages(prev => [...prev, newMessage]);
      setConversations(prev => prev.map(c => 
        String(c.id) === String(activeConversationId) ? { ...c, last_message: newMessage } : c
      ));
    } else {
      // Fallback to REST
      try {
        await api.sendMessage({
          conversation_id: activeConversationId,
          content,
          receiver_id: receiverId
        });
        refreshConversations();
      } catch (err) {
        console.error('Failed to send message', err);
      }
    }
  };

  const deleteMessage = (msgId: string | number) => {
    if (wsRef.current && isConnected) {
      wsRef.current.send(JSON.stringify({
        type: 'delete_message',
        msg_id: msgId,
        conversation_id: activeConversationId,
        receiver_id: activeConversation?.other_participant?.id
      }));
      // Optimistically update
      setMessages(prev => prev.map(m => String(m.id) === String(msgId) ? { ...m, is_deleted: true, content: 'This message was deleted' } : m));
    }
  };

  const reactToMessage = (msgId: string | number, emoji: string) => {
    if (wsRef.current && isConnected && user) {
      wsRef.current.send(JSON.stringify({
        type: 'react_message',
        msg_id: msgId,
        conversation_id: activeConversationId,
        receiver_id: activeConversation?.other_participant?.id,
        emoji: emoji
      }));
      // Optimistically update
      setMessages(prev => prev.map(m => {
        if (String(m.id) === String(msgId)) {
          const newReactions = { ...(m.reactions || {}) };
          if (emoji) newReactions[user.id] = emoji;
          else delete newReactions[user.id];
          return { ...m, reactions: newReactions };
        }
        return m;
      }));
    }
  };

  const markAsRead = async (conversationId: string | number) => {
    try {
      await api.markMessagesRead(conversationId);
      
      // Notify other user via WebSocket
      if (wsRef.current && isConnected && activeConversation) {
        wsRef.current.send(JSON.stringify({
          type: 'mark_read',
          conversation_id: conversationId,
          other_user_id: activeConversation.other_participant?.id
        }));
      }

      setConversations(prev => prev.map(c => 
        String(c.id) === String(conversationId) ? { ...c, unread_count: 0 } : c
      ));
    } catch (err) {
      console.error('Failed to mark messages as read', err);
    }
  };

  const sendTypingStatus = (isTyping: boolean) => {
    if (wsRef.current && isConnected && activeConversation) {
      wsRef.current.send(JSON.stringify({
        type: 'typing',
        conversation_id: activeConversationId,
        receiver_id: activeConversation.other_participant?.id,
        is_typing: isTyping
      }));
    }
  };

  const sendCallSignal = (payload: any) => {
    if (wsRef.current && isConnected) {
      wsRef.current.send(JSON.stringify(payload));
    }
  };

  return (
    <ChatContext.Provider value={{
      conversations,
      activeConversation,
      activeConversationId,
      messages,
      replyingToMessage,
      setReplyingToMessage,
      setActiveConversationId,
      sendMessage,
      deleteMessage,
      reactToMessage,
      markAsRead,
      sendTypingStatus,
      onlineUsers,
      typingUsers,
      isLoading,
      isConnected,
      refreshConversations,
      incomingCallSignal,
      setIncomingCallSignal,
      sendCallSignal
    }}>
      {children}
    </ChatContext.Provider>
  );
};
