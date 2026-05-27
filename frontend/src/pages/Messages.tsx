import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useChat } from '../contexts/ChatContext';
import { useAuth } from '../contexts/AuthContext';
import { useCall } from '../contexts/CallContext';
import apiClient from '../services/api';

const Messages: React.FC = () => {
  const { user } = useAuth();
  const { startCall } = useCall();
  const { 
    conversations, 
    activeConversation, 
    activeConversationId,
    messages, 
    setActiveConversationId, 
    sendMessage,
    markAsRead,
    refreshConversations,
    onlineUsers,
    typingUsers,
    sendTypingStatus,
    replyingToMessage,
    setReplyingToMessage,
    deleteMessage,
    reactToMessage
  } = useChat();

  const [inputText, setInputText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [showProfileSidebar, setShowProfileSidebar] = useState(false);
  const [newChatUsername, setNewChatUsername] = useState('');
  const [newChatLoading, setNewChatLoading] = useState(false);
  const [newChatError, setNewChatError] = useState('');
  
  // File Upload State
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const scrollRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Auto-scroll to bottom with timeout for dynamic sizing
  useEffect(() => {
    if (scrollRef.current) {
      setTimeout(() => {
        if (scrollRef.current) {
          scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
      }, 50);
    }
  }, [messages, typingUsers, activeConversationId]);

  useEffect(() => {
    // Close sidebar when clicking a new conversation
    setShowProfileSidebar(false);
  }, [activeConversationId]);

  useEffect(() => {
    if (activeConversation?.id && activeConversation.unread_count > 0) {
      markAsRead(activeConversation.id);
    }
  }, [activeConversation, markAsRead]);

  // Auto-select conversation from URL query param (e.g. /messages?conv=abc123)
  const [searchParams, setSearchParams] = useSearchParams();
  useEffect(() => {
    const convId = searchParams.get('conv');
    if (convId && conversations.length > 0) {
      setActiveConversationId(convId);
      // Clean up the URL
      searchParams.delete('conv');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, conversations]);

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputText(e.target.value);
    
    // Typing indicator logic
    sendTypingStatus(true);
    
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      sendTypingStatus(false);
    }, 2000);
  };

  const handleSend = async () => {
    if ((!inputText.trim() && !selectedFile) || !activeConversation?.other_participant?.id || !user) return;
    
    // Clear typing status immediately on send
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    sendTypingStatus(false);
    
    let attachmentUrl = undefined;
    if (selectedFile) {
        setIsUploading(true);
        try {
            const res = await apiClient.uploadMessageAttachment(selectedFile);
            attachmentUrl = res.url;
        } catch (e: any) {
            alert('Failed to upload attachment: ' + (e.message || JSON.stringify(e)));
            setIsUploading(false);
            return;
        }
        setIsUploading(false);
    }
    
    sendMessage(inputText.trim(), activeConversation.other_participant.id, replyingToMessage?.id, attachmentUrl);
    setInputText('');
    setSelectedFile(null);
    setReplyingToMessage(null);
  };

  const formatTime = (dateString: string) => {
    let parsedString = dateString;
    // Django backend sends timestamps in UTC. If the string lacks a timezone identifier, 
    // append 'Z' to force the browser to treat it as UTC and convert to the user's local time.
    if (!parsedString.endsWith('Z') && !parsedString.includes('+') && parsedString.length > 10) {
      parsedString += 'Z';
    }
    const date = new Date(parsedString);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const handleStartNewChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChatUsername.trim()) return;
    setNewChatLoading(true);
    setNewChatError('');
    try {
      const conv = await apiClient.getOrCreateConversation({ username: newChatUsername.trim() });
      await refreshConversations(); // Update context
      setActiveConversationId(conv.id);
      setShowNewChatModal(false);
      setNewChatUsername('');
    } finally {
      setNewChatLoading(false);
    }
  };

  const handleAccept = async (id: string | number) => {
    try {
      await apiClient.acceptConversation(id);
      await refreshConversations();
    } catch (err: any) {
      alert(err.message || 'Failed to accept conversation');
    }
  };

  const handleBlock = async (id: string | number) => {
    if (!window.confirm('Are you sure you want to block this user?')) return;
    try {
      await apiClient.blockConversation(id);
      await refreshConversations();
      setActiveConversationId(null);
    } catch (err: any) {
      alert(err.message || 'Failed to block conversation');
    }
  };

  return (
    <div className="h-[calc(100vh-76px)] md:h-[calc(100vh-80px)] w-full bg-slate-950 font-sans relative flex flex-col overflow-hidden shadow-2xl">
      
      {/* Dynamic Animated Background */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 -left-1/4 w-[150%] h-[150%] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900/40 via-slate-950/90 to-slate-950 animate-[spin_120s_linear_infinite] opacity-50 block"></div>
        <div className="absolute bottom-[-20%] right-[-10%] w-[70%] h-[70%] bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-purple-900/30 via-transparent to-transparent opacity-60 mix-blend-screen blur-[100px]"></div>
      </div>

      {/* Main Dual-Pane Container */}
      <div className="relative z-10 flex-1 w-full flex flex-col md:flex-row gap-0 overflow-hidden min-h-0">
        
        {/* Left Sidebar: Conversations */}
        <div className={`w-full md:w-[40%] lg:w-[35%] xl:w-[28%] 2xl:w-[22%] shrink-0 flex-none glass-dark border-r border-white/10 flex flex-col overflow-hidden backdrop-blur-2xl h-full ${activeConversation ? 'hidden md:flex' : 'flex'}`}>
          <div className="p-6 lg:p-8 pb-6 border-b border-white/5 relative bg-white/5 shrink-0">
            <div className="flex justify-between items-center">
              <h2 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-white to-slate-400 tracking-tight">Messages</h2>
              <button onClick={() => setShowNewChatModal(true)} className="p-2 bg-indigo-500/20 hover:bg-indigo-500/40 text-indigo-300 rounded-full transition-colors flex items-center justify-center" aria-label="New Chat">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4"></path></svg>
              </button>
            </div>
            
            <div className="mt-6 relative group">
              <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-indigo-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
              <input 
                type="text" 
                placeholder="Search..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-3.5 pl-12 pr-4 text-white placeholder-slate-500 focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 focus:bg-white/10 transition-all outline-none text-sm font-medium"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-2 custom-scrollbar">
            {conversations.length === 0 ? (
              <div className="text-center p-6 text-slate-500 font-medium text-sm">No conversations yet.<br/>Start chatting from a user profile!</div>
            ) : conversations
              .filter(chat => {
                const displayName = chat.other_participant?.username || '';
                return displayName.toLowerCase().includes(searchQuery.toLowerCase());
              })
              .map(chat => {
              const isActive = activeConversation?.id === chat.id;
              const otherUser = chat.other_participant;
              const isSelf = otherUser?.id === user?.id;
              const displayName = isSelf ? `${otherUser?.username || 'You'} (You)` : (otherUser?.username || 'Unknown');
              const displayTime = chat.last_message ? formatTime(chat.last_message.created_at) : '';
              const lastMsgText = chat.last_message?.content || 'Started conversation';
              
              return (
              <div 
                key={chat.id} 
                onClick={() => setActiveConversationId(chat.id)} 
                className={`cursor-pointer p-4 rounded-3xl transition-all duration-300 flex items-center gap-4 ${
                  isActive 
                    ? 'bg-indigo-600/20 border border-indigo-500/30 shadow-[inset_0_0_20px_rgba(79,70,229,0.15)]' 
                    : 'hover:bg-white/5 border border-transparent'
                }`}
              >
                <div className="relative shrink-0">
                  {otherUser?.avatar_url ? (
                    <img 
                      src={otherUser.avatar_url.startsWith('http') ? otherUser.avatar_url : `http://localhost:8000${otherUser.avatar_url}`} 
                      alt={displayName} 
                      className="w-14 h-14 rounded-full object-cover border-2 border-slate-700 shadow-sm" 
                      onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = `https://ui-avatars.com/api/?name=${displayName}&background=6366f1&color=fff`; }}
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center font-bold text-xl border-2 border-indigo-400/50 shadow-sm">
                      {displayName?.charAt(0)}
                    </div>
                  )}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-baseline mb-1">
                    <h3 className={`font-bold truncate ${isActive ? 'text-white' : 'text-slate-200'}`}>
                      {displayName}
                    </h3>
                    <span className="text-[11px] font-semibold text-slate-500 shrink-0 ml-2">{displayTime}</span>
                  </div>
                  <p className={`text-sm truncate font-medium ${isActive ? 'text-indigo-200' : 'text-slate-500'}`}>
                    {lastMsgText}
                  </p>
                </div>

                {chat.unread_count > 0 && (
                  <div className="w-6 h-6 rounded-full bg-indigo-500 flex items-center justify-center text-[11px] font-bold text-white shadow-[0_0_15px_rgba(79,70,229,0.4)] shrink-0">
                    {chat.unread_count}
                  </div>
                )}
              </div>
            )})}
          </div>
        </div>

        {/* Right Area: Active Chat & Profile Sidebar Flex Container */}
        <div className={`flex-1 flex overflow-hidden relative h-full min-w-0 bg-slate-950/20 backdrop-blur-3xl ${!activeConversation ? 'hidden md:flex' : 'flex'}`}>
          
          {/* Main Active Chat */}
          <div className="flex-1 flex flex-col overflow-hidden relative h-full min-w-0">
          
          {/* Chat Header */}
          {activeConversation ? (
            <>
              <div className="h-24 px-4 sm:px-8 border-b border-white/5 bg-white/5 flex items-center justify-between shrink-0">
                <div 
                  className="flex items-center gap-4 cursor-pointer hover:bg-white/5 p-2 -ml-2 rounded-2xl transition-colors"
                  onClick={() => setShowProfileSidebar(!showProfileSidebar)}
                >
                  <button 
                    onClick={() => setActiveConversationId(null)}
                    className="md:hidden p-2 text-slate-400 hover:text-white transition-colors"
                    aria-label="Back to conversations"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 19l-7-7 7-7"></path></svg>
                  </button>
                  <div className="relative">
                    {activeConversation.other_participant?.avatar_url ? (
                      <img 
                        src={activeConversation.other_participant.avatar_url.startsWith('http') ? activeConversation.other_participant.avatar_url : `http://localhost:8000${activeConversation.other_participant.avatar_url}`} 
                        alt="Avatar" 
                        className="w-12 h-12 rounded-full object-cover shadow-sm" 
                        onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = `https://ui-avatars.com/api/?name=${activeConversation.other_participant?.username}&background=6366f1&color=fff`; }}
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center font-bold shadow-sm">
                        {(activeConversation.other_participant?.username || '?').charAt(0)}
                      </div>
                    )}
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white">{activeConversation.other_participant?.username}</h3>
                    {typingUsers[activeConversation.id]?.includes(String(activeConversation.other_participant?.id)) ? (
                      <span className="text-sm font-semibold text-indigo-400 animate-pulse">
                        typing...
                      </span>
                    ) : (
                      <span className={`text-sm font-semibold ${onlineUsers.has(String(activeConversation.other_participant?.id)) ? 'text-emerald-400' : 'text-slate-500'}`}>
                        {onlineUsers.has(String(activeConversation.other_participant?.id)) ? 'Online' : 'Offline'}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <button 
                    onClick={() => startCall(activeConversation.other_participant.id, activeConversation.other_participant.username, 'audio')}
                    className="p-3 bg-white/5 hover:bg-white/10 text-slate-300 rounded-2xl transition-all border border-white/5"
                    title="Audio Call"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"></path></svg>
                  </button>
                  <button 
                    onClick={() => startCall(activeConversation.other_participant.id, activeConversation.other_participant.username, 'video')}
                    className="p-3 bg-white/5 hover:bg-white/10 text-slate-300 rounded-2xl transition-all border border-white/5"
                    title="Video Call"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"></path></svg>
                  </button>
                </div>
              </div>

              {/* Messages Area */}
              <div ref={scrollRef} className="flex-1 overflow-y-auto p-8 space-y-6 flex flex-col custom-scrollbar">
                {messages.map((msg, idx) => {
                  const msgTime = formatTime(msg.created_at);
                  const prevTime = idx > 0 ? formatTime(messages[idx - 1].created_at) : null;
                  const showTime = idx === 0 || prevTime !== msgTime;
                  const isMe = msg?.sender?.id === user?.id;
                  
                  return (
                    <div key={msg?.id || idx} className={`group flex flex-col w-full ${isMe ? 'items-end' : 'items-start'} mb-1`}>
                      {showTime && (
                        <div className="text-center mb-6 mt-4 self-center">
                          <span className="text-xs font-bold text-slate-500 uppercase tracking-widest bg-black/20 px-4 py-1.5 rounded-full border border-white/5">
                            {msgTime}
                          </span>
                        </div>
                      )}
                      
                      <div className={`relative flex items-center justify-center max-w-[75%] ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                        
                        {/* Hover Actions Menu */}
                        {!msg.is_deleted && (
                          <div className={`absolute top-1/2 -translate-y-1/2 ${isMe ? 'right-[100%] mr-3' : 'left-[100%] ml-3'} opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1.5 shrink-0 z-30`}>
                            {/* Emoji Picker HoverGroup */}
                            <div className="relative group/emoji flex items-center">
                              <button className="p-2 bg-slate-800 hover:bg-slate-700 rounded-full text-slate-400 hover:text-white backdrop-blur-md shadow-lg border border-white/10 hidden md:block transition-all">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                              </button>
                              <div className={`absolute top-1/2 -translate-y-1/2 ${isMe ? 'right-[100%] mr-1' : 'left-[100%] ml-1'} hidden group-hover/emoji:flex bg-slate-800 border border-white/10 p-1.5 rounded-full shadow-2xl gap-1.5 z-50`}>
                                 {['👍', '❤️', '😂', '😮', '😢', '🙏'].map(em => (
                                   <button key={em} onClick={() => reactToMessage(msg.id, em)} className="hover:scale-125 transition-transform text-xl px-1">{em}</button>
                                 ))}
                              </div>
                            </div>
                            {/* Reply Button */}
                            <button onClick={() => setReplyingToMessage(msg)} className="p-2 bg-slate-800 hover:bg-slate-700 rounded-full text-slate-400 hover:text-white backdrop-blur-md shadow-lg border border-white/10 hidden md:block transition-all" title="Reply">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6"></path></svg>
                            </button>
                            {/* Delete Button */}
                            {isMe && (
                              <button onClick={() => deleteMessage(msg.id)} className="p-2 bg-slate-800 hover:bg-red-500/20 rounded-full text-slate-400 hover:text-red-400 backdrop-blur-md shadow-lg border border-white/10 hidden md:block transition-all" title="Unsend">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                              </button>
                            )}
                          </div>
                        )}

                        <div className={`
                          relative px-5 py-3 rounded-2xl font-medium text-base leading-relaxed shadow-md pb-7 w-full
                          ${isMe 
                            ? 'bg-gradient-to-br from-indigo-600 to-indigo-700 text-white rounded-br-sm' 
                            : 'bg-white/10 backdrop-blur-md border border-white/10 text-slate-100 rounded-bl-sm'}
                        `}>
                          
                          {/* Embedded Reply Preview */}
                          {msg.reply_to && (
                            <div className="mb-2 p-2.5 bg-black/20 backdrop-blur-sm rounded-xl border-l-4 border-white/40 text-sm cursor-pointer hover:bg-black/30 transition-colors">
                               <span className="font-bold block opacity-90 text-xs mb-0.5">{msg.reply_to.sender?.username || 'Unknown'}</span>
                               <span className="opacity-80 line-clamp-1">{msg.reply_to.is_deleted ? 'This message was deleted' : msg.reply_to.content}</span>
                            </div>
                          )}

                          {/* Message Content / Tombstone */}
                          {msg.is_deleted ? (
                             <span className="italic opacity-60 text-[15px]">This message was deleted</span>
                          ) : (
                             <div className="flex flex-col gap-2">
                               {msg.attachment && (
                                  <div className="mb-1">
                                     {msg.attachment.match(/\.(jpeg|jpg|gif|png|webp)(\?.*)?$/i) ? (
                                        <img src={msg.attachment.startsWith('http') ? msg.attachment : `http://localhost:8000${msg.attachment}`} alt="Attachment" className="max-w-full rounded-lg max-h-60 object-contain cursor-pointer shadow-sm hover:opacity-90 transition-opacity" onClick={() => window.open(msg.attachment?.startsWith('http') ? msg.attachment : `http://localhost:8000${msg.attachment}`, '_blank')} />
                                     ) : (
                                        <a href={msg.attachment.startsWith('http') ? msg.attachment : `http://localhost:8000${msg.attachment}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 p-3 bg-black/20 border border-white/10 rounded-xl hover:bg-black/30 transition-all text-sm group/file">
                                           <div className="p-2 bg-indigo-500/20 text-indigo-400 rounded-lg group-hover/file:bg-indigo-500 group-hover/file:text-white transition-colors">
                                               <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13"></path></svg>
                                           </div>
                                           <span className="truncate font-bold text-slate-200 group-hover/file:text-white">Download File</span>
                                        </a>
                                     )}
                                  </div>
                               )}
                               {msg.content && <span className="break-words block">{msg.content}</span>}
                             </div>
                          )}
                          
                          {/* Reactions Badge */}
                          {msg.reactions && Object.keys(msg.reactions).length > 0 && !msg.is_deleted && (
                            <div className={`absolute -bottom-3 ${isMe ? 'right-2' : 'left-2'} bg-slate-800 border border-white/10 rounded-full px-2 py-0.5 flex shadow-[0_4px_12px_rgba(0,0,0,0.5)] text-[13px] gap-0.5 z-20`}>
                              {Array.from(new Set(Object.values(msg.reactions))).slice(0, 3).map((emoji, i) => (
                                <span key={i} className="drop-shadow-md">{emoji}</span>
                              ))}
                              {Object.keys(msg.reactions).length > 1 && <span className="text-xs text-slate-300 ml-1 font-bold self-center">{Object.keys(msg.reactions).length}</span>}
                            </div>
                          )}
                          
                          {/* Read Receipts */}
                          {isMe && (
                            <div className="absolute bottom-1.5 right-3 flex items-center gap-0.5 scale-[0.8] origin-right">
                              <div className={`flex items-center ${msg.read_at || msg.is_read ? 'text-blue-300' : 'text-indigo-200/60'}`}>
                                {msg.delivered_at || msg.read_at || msg.is_read ? (
                                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M20 6L9 17l-5-5"></path>
                                    <path d="M12 17l11-11" className="translate-x-[-4px] opacity-100"></path>
                                  </svg>
                                ) : (
                                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M20 6L9 17l-5-5"></path>
                                  </svg>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Approval Overlay */}
              {activeConversation.status === 'pending' && activeConversation.initiator_id !== user?.id?.toString() && (
                <div className="absolute inset-0 z-20 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-8 text-center">
                  <div className="max-w-sm">
                    <div className="w-20 h-20 bg-indigo-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                      <svg className="w-10 h-10 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path></svg>
                    </div>
                    <h4 className="text-2xl font-bold text-white mb-2">Chat Request</h4>
                    <p className="text-slate-400 mb-8 leading-relaxed">
                      <span className="text-indigo-400 font-bold">{activeConversation.other_participant?.username}</span> wants to start a conversation with you.
                    </p>
                    <div className="flex flex-col gap-3">
                      <button 
                        onClick={() => handleAccept(activeConversation.id)}
                        className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-2xl transition-all shadow-lg shadow-indigo-500/25"
                      >
                        Accept Request
                      </button>
                      <div className="flex gap-3">
                        <button 
                          onClick={() => handleBlock(activeConversation.id)}
                          className="flex-1 py-3 bg-white/5 hover:bg-red-500/20 text-slate-400 hover:text-red-400 font-bold rounded-xl transition-all border border-white/10"
                        >
                          Block
                        </button>
                        <button 
                          onClick={() => setActiveConversationId(null)}
                          className="flex-1 py-3 bg-transparent hover:bg-white/5 text-slate-500 font-bold rounded-xl transition-all"
                        >
                          Ignore
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Blocked State */}
              {activeConversation.status === 'blocked' && (
                <div className="absolute inset-0 z-20 bg-slate-950/90 backdrop-blur-xl flex items-center justify-center p-8 text-center text-slate-500 font-bold">
                  This conversation is blocked.
                </div>
              )}

              <div className={`relative p-6 pt-4 bg-black/20 border-t border-white/5 shrink-0 ${activeConversation.status !== 'accepted' && activeConversation.other_participant?.id !== user?.id ? 'opacity-20 pointer-events-none grayscale' : ''}`}>
                
                {/* Active Reply View */}
                {replyingToMessage && (
                  <div className="absolute bottom-[100%] left-0 w-full px-6 py-3 bg-slate-900/90 backdrop-blur-xl border-t border-b border-white/10 flex items-center justify-between z-10 shadow-[0_-10px_20px_rgba(0,0,0,0.5)]">
                    <div className="flex flex-col border-l-[3px] border-indigo-500 pl-3 min-w-0">
                      <span className="text-xs font-bold text-indigo-400 mb-0.5">Replying to {replyingToMessage.sender?.username || 'User'}</span>
                      <span className="text-sm text-slate-300 truncate max-w-[200px] sm:max-w-md md:max-w-lg">{replyingToMessage.is_deleted ? 'This message was deleted' : replyingToMessage.content}</span>
                    </div>
                    <button onClick={() => setReplyingToMessage(null)} className="p-2 hover:bg-white/10 rounded-full text-slate-400 transition-colors ml-4 shrink-0">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                    </button>
                  </div>
                )}

                {/* Active Attachment Preview */}
                {selectedFile && (
                  <div className="absolute bottom-[100%] left-0 w-full px-6 py-3 bg-slate-900/90 backdrop-blur-xl border-t border-b border-white/10 flex items-center justify-between z-10 shadow-[0_-10px_20px_rgba(0,0,0,0.5)]">
                    <div className="flex flex-col border-l-[3px] border-emerald-500 pl-3 min-w-0">
                      <span className="text-xs font-bold text-emerald-400 mb-0.5">Attached File</span>
                      <span className="text-sm text-slate-300 truncate max-w-[200px] sm:max-w-md md:max-w-lg">{selectedFile.name}</span>
                    </div>
                    <button onClick={() => { if(!isUploading) setSelectedFile(null) }} className="p-2 hover:bg-white/10 rounded-full text-slate-400 transition-colors ml-4 shrink-0" disabled={isUploading}>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                    </button>
                  </div>
                )}

                <div className="relative flex items-center gap-2 bg-white/5 border border-white/10 p-2 pl-4 rounded-[2rem] focus-within:ring-2 ring-indigo-500/50 transition-all z-20">
                  
                  {/* Attachment Icon */}
                  <input type="file" ref={fileInputRef} className="hidden" onChange={(e) => { if(e.target.files && e.target.files.length > 0) setSelectedFile(e.target.files[0]) }} />
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading}
                    className={`p-3 rounded-full transition-all shrink-0 relative ${isUploading ? 'text-indigo-400 opacity-50 cursor-not-allowed' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
                    title="Add attachment"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4"></path></svg>
                    {selectedFile && <div className="absolute top-2 right-2 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-slate-800 shadow-sm"></div>}
                  </button>

                  <textarea 
                    id="chat-message-input"
                    rows={1}
                    placeholder="Type your message..."
                    value={inputText}
                    onChange={handleInputChange}
                    onKeyDown={(e) => { if(e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                    className="flex-1 bg-transparent border-none focus:ring-0 text-white placeholder-slate-500 resize-none py-4 outline-none font-medium"
                    style={{ minHeight: '56px' }}
                  />
                  
                  <button onClick={handleSend} disabled={isUploading || (!inputText.trim() && !selectedFile)} className="bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-400 hover:to-purple-400 text-white p-4 rounded-full shadow-[0_0_20px_rgba(99,102,241,0.4)] hover:shadow-[0_0_30px_rgba(99,102,241,0.6)] hover:scale-105 transition-all shrink-0 cursor-pointer disabled:opacity-50 disabled:grayscale disabled:hover:scale-100 disabled:cursor-not-allowed">
                    {isUploading ? (
                      <svg className="w-5 h-5 ml-0.5 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path></svg>
                    ) : (
                      <svg className="w-5 h-5 ml-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path></svg>
                    )}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center opacity-50">
              <svg className="w-24 h-24 text-slate-600 mb-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path></svg>
              <h3 className="text-xl font-medium text-white">Select a conversation</h3>
              <p className="text-slate-400 mt-2">Choose someone to start chatting with</p>
            </div>
          )}

          </div>

          {/* Profile Sidebar */}
          {showProfileSidebar && activeConversation && (
            <div className="w-[340px] xl:w-[380px] shrink-0 bg-slate-900 border-l border-white/10 flex flex-col overflow-hidden h-full absolute right-0 z-40 md:relative shadow-2xl">
              
              {/* Sidebar Header */}
              <div className="h-24 px-6 bg-slate-900/50 border-b border-white/5 flex items-center justify-start gap-6 shrink-0 z-10 w-full relative">
                <button 
                  onClick={() => setShowProfileSidebar(false)}
                  className="p-2 -ml-2 text-slate-400 hover:text-white hover:bg-white/5 rounded-full transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12"></path></svg>
                </button>
                <h3 className="text-lg font-bold text-white">Contact Info</h3>
              </div>

              {/* Sidebar Content */}
              <div className="flex-1 overflow-y-auto custom-scrollbar bg-slate-950 pb-8 relative">
                
                {/* Profile Details */}
                <div className="bg-slate-900 px-6 py-8 flex flex-col items-center text-center shadow-sm">
                  {activeConversation.other_participant?.avatar_url ? (
                    <img 
                      src={activeConversation.other_participant.avatar_url.startsWith('http') ? activeConversation.other_participant.avatar_url : `http://localhost:8000${activeConversation.other_participant.avatar_url}`} 
                      alt="Profile" 
                      className="w-40 h-40 rounded-full object-cover shadow-xl border-4 border-slate-800 mb-5" 
                      onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = `https://ui-avatars.com/api/?name=${activeConversation.other_participant?.username}&background=6366f1&color=fff&size=200`; }}
                    />
                  ) : (
                    <div className="w-40 h-40 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center font-bold text-6xl shadow-xl border-4 border-slate-800 mb-5">
                      {(activeConversation.other_participant?.username || '?').charAt(0)}
                    </div>
                  )}
                  <h2 className="text-2xl font-bold text-white mb-1 break-words w-full">{activeConversation.other_participant?.username}</h2>
                  
                  {/* Action Row */}
                  <div className="flex gap-8 justify-center w-full">
                    <button onClick={() => startCall(activeConversation.other_participant.id, activeConversation.other_participant.username, 'audio')} className="flex flex-col items-center gap-2 group">
                      <div className="w-12 h-12 rounded-2xl bg-white/5 group-hover:bg-indigo-500/20 text-slate-300 group-hover:text-indigo-400 flex items-center justify-center transition-all">
                         <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"></path></svg>
                      </div>
                      <span className="text-xs font-semibold text-slate-400">Audio</span>
                    </button>
                    <button onClick={() => startCall(activeConversation.other_participant.id, activeConversation.other_participant.username, 'video')} className="flex flex-col items-center gap-2 group">
                      <div className="w-12 h-12 rounded-2xl bg-white/5 group-hover:bg-indigo-500/20 text-slate-300 group-hover:text-indigo-400 flex items-center justify-center transition-all">
                         <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"></path></svg>
                      </div>
                      <span className="text-xs font-semibold text-slate-400">Video</span>
                    </button>
                    <button onClick={() => alert('Search feature coming soon')} className="flex flex-col items-center gap-2 group">
                      <div className="w-12 h-12 rounded-2xl bg-white/5 group-hover:bg-indigo-500/20 text-slate-300 group-hover:text-indigo-400 flex items-center justify-center transition-all">
                         <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
                      </div>
                      <span className="text-xs font-semibold text-slate-400">Search</span>
                    </button>
                  </div>
                </div>

                <div className="h-2 w-full bg-slate-950"></div>

                {/* About Section */}
                <div className="bg-slate-900 px-6 py-5 shadow-sm">
                  <h4 className="text-[13px] font-bold text-slate-500 uppercase tracking-widest mb-3">About</h4>
                  <p className="text-base text-slate-200 font-medium leading-relaxed break-words w-full">
                    {activeConversation.other_participant?.bio || "Hey there! I am using MuConnect."}
                  </p>
                </div>

                <div className="h-2 w-full bg-slate-950"></div>

                {/* Shared Media */}
                <div className="bg-slate-900 px-6 py-5 shadow-sm">
                  <div className="flex justify-between items-center mb-4">
                    <h4 className="text-[13px] font-bold text-slate-500 uppercase tracking-widest">Media, links and docs</h4>
                    <svg className="w-5 h-5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path></svg>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {/* Dummy placeholders for a rich feel */}
                    <div className="aspect-square bg-slate-800 rounded-lg flex items-center justify-center text-slate-600"><svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg></div>
                    <div className="aspect-square bg-slate-800 rounded-lg flex items-center justify-center text-slate-600"><svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg></div>
                    <div className="aspect-square bg-slate-800 rounded-lg flex items-center justify-center text-slate-600"><svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"></path></svg></div>
                  </div>
                </div>

                <div className="h-2 w-full bg-slate-950"></div>

                {/* Settings & Block */}
                <div className="bg-slate-900 shadow-sm py-2">
                  <button onClick={() => alert('Mute feature coming soon')} className="w-full px-6 py-4 flex items-center gap-4 hover:bg-white/5 transition-colors text-slate-200">
                    <svg className="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"></path></svg>
                    <span className="font-semibold text-[15px]">Mute notifications</span>
                  </button>
                </div>
                
                <div className="h-2 w-full bg-slate-950"></div>
                
                <div className="bg-slate-900 shadow-sm py-2 mt-2">
                  <button onClick={() => { handleBlock(activeConversation.id); setShowProfileSidebar(false); }} className="w-full px-6 py-4 flex items-center gap-4 hover:bg-red-500/10 transition-colors text-red-500 cursor-pointer">
                    <svg className="w-6 h-6 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"></path></svg>
                    <span className="font-semibold text-[15px]">Block User</span>
                  </button>
                  <button onClick={() => alert('Report feature coming soon')} className="w-full px-6 py-4 flex items-center gap-4 hover:bg-red-500/10 transition-colors text-red-500 cursor-pointer">
                    <svg className="w-6 h-6 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
                    <span className="font-semibold text-[15px]">Report User</span>
                  </button>
                </div>

              </div>
            </div>
          )}

        </div>
      </div>

      {/* New Chat Modal */}
      {showNewChatModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
          <div className="bg-slate-900 border border-white/10 p-8 rounded-3xl w-full max-w-md shadow-2xl relative">
            <button onClick={() => setShowNewChatModal(false)} className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
            </button>
            <h3 className="text-2xl font-bold text-white mb-2">New Message</h3>
            <p className="text-sm text-slate-400 mb-6">Enter the exact username of the person you want to chat with.</p>
            
            {newChatError && <div className="mb-4 p-3 bg-red-500/20 text-red-400 text-sm rounded-lg font-medium">{newChatError}</div>}
            
            <form onSubmit={handleStartNewChat}>
              <input 
                type="text" 
                autoFocus
                placeholder="Username (e.g. john_doe)" 
                value={newChatUsername}
                onChange={(e) => setNewChatUsername(e.target.value)}
                className="w-full bg-slate-800/50 border border-white/10 rounded-xl py-3 px-4 text-white placeholder-slate-500 focus:ring-2 focus:ring-indigo-500/50 outline-none font-medium mb-6"
              />
              <button 
                type="submit" 
                disabled={newChatLoading || !newChatUsername.trim()}
                className="w-full py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_4px_14px_0_rgb(79,70,229,0.39)]"
              >
                {newChatLoading ? 'Starting...' : 'Start Chat'}
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default Messages;
