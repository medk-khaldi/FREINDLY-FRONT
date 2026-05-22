import React, { useState, useEffect, useRef, useCallback } from 'react';
import messagingService from '../../services/messagingService';
import { io } from 'socket.io-client';
import { useAuth } from '../../contexts/AuthContext';
import { getImageUrl } from '../../utils/imageUtils';

const MessengerTab = ({ initialConversationId }) => {
  const { user: currentUser } = useAuth();
  
  const currentUserId = currentUser?._id || currentUser?.id;

  const [conversations, setConversations] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [showContacts, setShowContacts] = useState(false);
  const [socket, setSocket] = useState(null);
  const [isTyping, setIsTyping] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const timerRef = useRef(null);
  const scrollRef = useRef(null);
  const activeConversationRef = useRef(null);
  const currentUserIdRef = useRef(currentUserId);

  // Keep refs in sync with state
  useEffect(() => {
    activeConversationRef.current = activeConversation;
  }, [activeConversation]);

  useEffect(() => {
    currentUserIdRef.current = currentUserId;
  }, [currentUserId]);

  // Socket initialization - runs ONCE
  useEffect(() => {
    const initMessenger = async () => {
      try {
        const [convs, contactList] = await Promise.all([
          messagingService.getConversations(),
          messagingService.getContacts()
        ]);
        const directConvs = convs.filter(c => c.type === 'direct');
        setConversations(directConvs);
        setContacts(contactList);

        // Auto-select if initialConversationId is provided
        if (initialConversationId) {
          const target = directConvs.find(c => c._id === initialConversationId);
          if (target) {
            setActiveConversation(target);
          }
        }
      } catch (err) {
        console.error("Error initializing messenger:", err);
      }
    };

    initMessenger();

    const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
    const socketUrl = apiUrl.replace(/\/api\/?$/, '');
    
    const newSocket = io(`${socketUrl}/messaging`, {
      withCredentials: true,
      transports: ['websocket']
    });
    setSocket(newSocket);
    
    newSocket.on('user_status_changed', ({ userId, isOnline, lastSeen }) => {
      console.log(`📡 Status changed for ${userId}: ${isOnline ? 'ONLINE' : 'OFFLINE'}`);
      
      setContacts(prev => prev.map(c => 
        String(c._id) === String(userId) ? { ...c, isOnline, lastSeen } : c
      ));

      setConversations(prev => {
        const updated = prev.map(conv => {
          const hasUser = conv.participants.some(p => String(p.userId) === String(userId));
          if (hasUser) {
            return {
              ...conv,
              participants: conv.participants.map(p => 
                String(p.userId) === String(userId) ? { ...p, isOnline, lastSeen } : p
              )
            };
          }
          return conv;
        });
        return updated;
      });

      // Update activeConversation if it's the user who changed status
      setActiveConversation(prev => {
        if (!prev) return null;
        const hasUser = prev.participants.some(p => String(p.userId) === String(userId));
        if (hasUser) {
          return {
            ...prev,
            participants: prev.participants.map(p => 
              String(p.userId) === String(userId) ? { ...p, isOnline, lastSeen } : p
            )
          };
        }
        return prev;
      });
    });

    newSocket.on('new_message', (msg) => {
      setMessages(prev => [...prev, msg]);
      setConversations(prev => {
        const exists = prev.find(c => c._id === msg.conversationId);
        if (exists) {
          return prev.map(c => 
            c._id === msg.conversationId 
              ? { ...c, lastMessage: { content: msg.type === 'text' ? msg.content : `📁 ${msg.type}`, createdAt: msg.createdAt }, unreadCount: (c.unreadCount || 0) + (activeConversationRef.current?._id === c._id ? 0 : 1) } 
              : c
          );
        } else {
          messagingService.getConversations().then(convs => {
            setConversations(convs.filter(c => c.type === 'direct'));
          });
          return prev;
        }
      });
    });

    newSocket.on('message_notification', ({ conversationId, message }) => {
      setConversations(prev => {
        const exists = prev.find(c => c._id === conversationId);
        if (exists) {
          return prev.map(c => 
            c._id === conversationId 
              ? { ...c, lastMessage: { content: message.type === 'text' ? message.content : `📁 ${message.type}`, createdAt: message.createdAt }, unreadCount: (c.unreadCount || 0) + (activeConversationRef.current?._id === c._id ? 0 : 1) } 
              : c
          );
        } else {
          messagingService.getConversations().then(convs => {
            setConversations(convs.filter(c => c.type === 'direct'));
          });
          return prev;
        }
      });
    });

    newSocket.on('messages_read', ({ conversationId, readerId }) => {
      console.log(`📖 Messages read in ${conversationId} by ${readerId}`);
      if (String(readerId) !== String(currentUserIdRef.current)) {
        setMessages(prev => prev.map(msg => {
          if (msg.conversationId === conversationId && String(msg.senderId) === String(currentUserIdRef.current)) {
            const alreadyRead = msg.readBy?.some(r => String(r.userId) === String(readerId));
            if (!alreadyRead) {
              return {
                ...msg,
                readBy: [...(msg.readBy || []), { userId: readerId, readAt: new Date() }]
              };
            }
          }
          return msg;
        }));
      }
    });

    newSocket.on('user_typing', ({ conversationId, userId }) => {
      if (activeConversationRef.current?._id === conversationId && userId !== currentUserIdRef.current) {
        setIsTyping(true);
        setTimeout(() => setIsTyping(false), 3000);
      }
    });

    // 🌊 Handle AI Streaming for staff view
    newSocket.on('ai_response_chunk', ({ conversationId, chunk }) => {
      if (activeConversationRef.current?._id === conversationId) {
        setIsTyping(false);
        setMessages(prev => {
          const lastMsg = prev[prev.length - 1];
          if (lastMsg && lastMsg.senderModel === 'AI' && lastMsg.isStreaming) {
            const updated = [...prev];
            updated[updated.length - 1] = {
              ...lastMsg,
              content: lastMsg.content + chunk
            };
            return updated;
          } else {
            return [...prev, {
              _id: 'streaming-ai-msg',
              senderId: 'ai-assistant',
              senderModel: 'AI',
              senderName: 'Assistant IA',
              senderRole: 'bot',
              content: chunk,
              type: 'text',
              createdAt: new Date(),
              isStreaming: true
            }];
          }
        });
      }
    });

    newSocket.on('ai_response_complete', ({ conversationId, message }) => {
      if (activeConversationRef.current?._id === conversationId) {
        setMessages(prev => {
          const filtered = prev.filter(m => m._id !== 'streaming-ai-msg');
          if (filtered.find(m => m._id === message._id)) return filtered;
          return [...filtered, message];
        });
      }
      // Also update conversation list last message
      setConversations(prev => prev.map(c => 
        c._id === conversationId 
          ? { ...c, lastMessage: { content: message.content, createdAt: message.createdAt } }
          : c
      ));
    });

    newSocket.on('ai_typing', ({ conversationId }) => {
      if (activeConversationRef.current?._id === conversationId) setIsTyping(true);
    });

    newSocket.on('ai_stop_typing', ({ conversationId }) => {
      if (activeConversationRef.current?._id === conversationId) setIsTyping(false);
    });

    return () => newSocket.disconnect();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load messages when activeConversation changes (not when socket changes)
  useEffect(() => {
    if (activeConversation && socket) {
      const loadMessages = async () => {
        const history = await messagingService.getMessages(activeConversation._id);
        setMessages(history);
        socket.emit('join_conversation', activeConversation._id);
        if (activeConversation.unreadCount > 0) {
          await messagingService.markAsRead(activeConversation._id);
          setConversations(prev => prev.map(c => c._id === activeConversation._id ? { ...c, unreadCount: 0 } : c));
        }
      };
      loadMessages();
    }
  // Only reload when the conversation ID changes, not on every object reference change
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeConversation?._id]);

  useEffect(() => {
    if (initialConversationId && conversations.length > 0) {
      const target = conversations.find(c => c._id === initialConversationId);
      if (target) {
        setActiveConversation(target);
      }
    }
  }, [initialConversationId, conversations]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const handleSend = () => {
    if (!newMessage.trim() || !socket || !activeConversation) return;

    socket.emit('send_message', {
      conversationId: activeConversation._id,
      content: newMessage,
      type: 'text'
    });

    setNewMessage('');
  };

  const startConversation = async (contact) => {
    try {
      const conv = await messagingService.getOrCreateConversation(contact._id);
      setActiveConversation(conv);
      setConversations(prev => {
        if (!prev.find(c => c._id === conv._id)) return [conv, ...prev];
        return prev;
      });
      setShowContacts(false);
    } catch (err) {
      console.error("Error starting conversation:", err);
    }
  };

  const handleTyping = (e) => {
    setNewMessage(e.target.value);
    if (socket && activeConversation) {
      socket.emit('typing', { conversationId: activeConversation._id });
    }
  };

  const getParticipantName = (conv) => {
    const other = conv.participants.find(p => p.userId !== currentUserId);
    return other?.fullName || other?.userName || "Utilisateur";
  };

  const getParticipantPhoto = (conv) => {
    const other = conv.participants.find(p => p.userId !== currentUserId);
    if (!other?.userPhoto) return null;
    return getImageUrl(other.userPhoto);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file || !activeConversation) return;

    try {
      const res = await messagingService.uploadMedia(file);
      
      let type = 'file';
      if (res.type.startsWith('image/')) type = 'image';

      if (socket) {
        socket.emit('send_message', {
          conversationId: activeConversation._id,
          content: '',
          type: type,
          mediaUrl: res.url,
          mediaName: res.name,
          mediaMimeType: res.type,
          mediaSize: res.size
        });
      }
    } catch (err) {
      console.error("Upload failed:", err);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
        const audioFile = new File([audioBlob], `vocal-${Date.now()}.wav`, { type: 'audio/wav' });
        
        try {
          const res = await messagingService.uploadMedia(audioFile);
          if (socket) {
            socket.emit('send_message', {
              conversationId: activeConversation._id,
              content: '',
              type: 'voice',
              mediaUrl: res.url,
              mediaName: res.name,
              mediaMimeType: res.type,
              mediaSize: res.size,
              mediaDuration: recordingDuration
            });
          }
        } catch (err) {
          console.error("Vocal upload failed:", err);
        }
        
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingDuration(0);
      timerRef.current = setInterval(() => {
        setRecordingDuration(prev => prev + 1);
      }, 1000);

    } catch (err) {
      console.error("Microphone access denied:", err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      clearInterval(timerRef.current);
    }
  };

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="flex h-[700px] bg-white dark:bg-slate-800 rounded-3xl shadow-2xl overflow-hidden border border-gray-100 dark:border-slate-700 transition-colors">
      <input 
        type="file" 
        id="chat-file-input" 
        className="hidden" 
        onChange={handleFileUpload}
      />
      
      {/* Sidebar - Visible on Desktop, Hidden on Mobile if conversation active */}
      <div className={`w-full md:w-80 border-r border-gray-100 dark:border-slate-700 flex flex-col bg-gray-50/20 dark:bg-slate-900/10 ${activeConversation ? 'hidden md:flex' : 'flex'}`}>
        <div className="p-6 border-b border-gray-100 dark:border-slate-700 flex items-center justify-between">
          <h2 className="text-xl font-black text-slate-900 dark:text-white">Messages</h2>
          <button 
            onClick={() => setShowContacts(!showContacts)}
            className="p-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-100 dark:shadow-none"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {showContacts ? (
            <div className="p-4 space-y-2">
              <div className="flex items-center justify-between mb-3 px-2">
                <p className="text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest">Contacts Disponibles</p>
                <button onClick={() => setShowContacts(false)} className="text-[10px] font-black text-blue-600 uppercase">Retour</button>
              </div>
              {contacts.map(contact => (
                <div 
                  key={contact._id} 
                  onClick={() => startConversation(contact)}
                  className="p-3 flex items-center gap-3 rounded-2xl hover:bg-white dark:hover:bg-slate-800 hover:shadow-sm cursor-pointer transition-all border border-transparent hover:border-gray-100 dark:hover:border-slate-700"
                >
                  <div className="w-10 h-10 bg-gradient-to-tr from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center text-white font-black text-sm uppercase relative">
                    {contact.username.charAt(0)}
                    {contact.isOnline && (
                      <span className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-500 border-2 border-white dark:border-slate-900 rounded-full"></span>
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{contact.username}</p>
                    <p className="text-[10px] text-gray-500 dark:text-slate-400 font-bold uppercase">{contact.role}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="divide-y divide-gray-50 dark:divide-slate-700/50">
              {conversations.length === 0 ? (
                <div className="p-10 text-center text-gray-400">
                  <p className="text-xs font-bold">Aucune conversation. Commencez-en une !</p>
                </div>
              ) : (
                conversations.map(conv => {
                  const other = conv.participants.find(p => p.userId !== currentUserId);
                  return (
                    <div 
                      key={conv._id}
                      onClick={() => setActiveConversation(conv)}
                      className={`p-4 flex items-center gap-4 cursor-pointer transition-all border-l-4 ${
                        activeConversation?._id === conv._id 
                          ? 'bg-blue-50 dark:bg-blue-900/20 border-l-blue-600' 
                          : 'border-l-transparent hover:bg-gray-50/50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      {getParticipantPhoto(conv) ? (
                        <img 
                          src={getParticipantPhoto(conv)} 
                          alt="Avatar" 
                          className="w-12 h-12 rounded-2xl shadow-sm object-cover border border-gray-100 dark:border-slate-700"
                        />
                      ) : (
                        <div className="w-12 h-12 bg-white dark:bg-slate-800 rounded-2xl shadow-sm flex items-center justify-center text-blue-600 dark:text-blue-400 font-black text-lg border border-gray-100 dark:border-slate-700 relative">
                          {getParticipantName(conv).charAt(0)}
                          {other?.isOnline && (
                            <span className="absolute top-0 right-0 w-3.5 h-3.5 bg-emerald-500 border-2 border-white dark:border-slate-900 rounded-full"></span>
                          )}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-center mb-0.5">
                          <span className={`text-sm truncate ${conv.unreadCount > 0 ? 'font-black text-blue-600 dark:text-blue-400' : 'font-black text-slate-800 dark:text-slate-100'}`}>
                            {getParticipantName(conv)}
                          </span>
                          <span className={`text-[9px] font-bold ${conv.unreadCount > 0 ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400 dark:text-slate-500'}`}>
                            {conv.lastMessage ? new Date(conv.lastMessage.createdAt).toLocaleString('fr-FR', {day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute:'2-digit'}) : ''}
                          </span>
                        </div>
                        <p className={`text-xs truncate ${conv.unreadCount > 0 ? 'font-black text-slate-900 dark:text-white' : 'text-gray-500 dark:text-slate-400 font-medium'}`}>
                          {conv.lastMessage?.content || "Dites bonjour ! 👋"}
                        </p>
                      </div>
                      {conv.unreadCount > 0 && (
                        <div className="w-5 h-5 bg-blue-600 text-white text-[10px] font-black rounded-full flex items-center justify-center">
                          {conv.unreadCount}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className={`flex-1 flex flex-col bg-gray-50/50 dark:bg-slate-900/20 ${!activeConversation ? 'hidden md:flex' : 'flex'}`}>
        {activeConversation ? (
          <>
            {/* Header */}
            <div className="p-4 md:p-6 bg-white dark:bg-slate-800 border-b border-gray-100 dark:border-slate-700 flex items-center gap-4 transition-colors">
              {/* Back Button for Mobile */}
              <button 
                onClick={() => setActiveConversation(null)}
                className="md:hidden p-2 text-slate-400 hover:text-slate-600 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
              </button>

              {getParticipantPhoto(activeConversation) ? (
                <img 
                  src={getParticipantPhoto(activeConversation)} 
                  alt="Avatar" 
                  className="w-10 h-10 md:w-12 md:h-12 rounded-2xl shadow-sm object-cover border border-gray-100 dark:border-slate-700"
                />
              ) : (
                <div className="w-10 h-10 md:w-12 md:h-12 bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl flex items-center justify-center text-white font-black text-xl">
                  {getParticipantName(activeConversation).charAt(0)}
                </div>
              )}
              <div className="flex-1">
                <h3 className="font-black text-slate-900 dark:text-white text-sm md:text-base">{getParticipantName(activeConversation)}</h3>
                {(() => {
                  const other = activeConversation.participants.find(p => String(p.userId) !== String(currentUserId));
                  const isOnline = other?.isOnline;
                  return (
                    <div className="flex items-center gap-1.5">
                      <span className={`w-1.5 h-1.5 ${isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-gray-400'} rounded-full`}></span>
                      <p className="text-[9px] md:text-[10px] text-gray-400 font-black uppercase">
                        {isOnline ? 'En ligne' : 'Hors ligne'}
                      </p>
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* Messages Area */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 custom-scrollbar">
              {messages.map((msg, idx) => {
                const isMine = msg.senderId && currentUserId && String(msg.senderId) === String(currentUserId);
                return (
                  <div key={idx} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[85%] md:max-w-[70%] group`}>
                      <div className={`p-3 md:p-4 rounded-2xl md:rounded-3xl shadow-sm text-sm font-bold ${
                        isMine 
                          ? 'bg-blue-600 text-white rounded-br-none' 
                          : 'bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 border border-gray-100 dark:border-slate-700 rounded-bl-none'
                      }`}>
                        {msg.type === 'image' ? (
                          <div className="space-y-2">
                            <img 
                              src={getImageUrl(msg.mediaUrl)} 
                              alt="Attachment" 
                              className="max-w-full rounded-xl cursor-pointer hover:opacity-90 transition-opacity max-h-60 object-cover"
                              onClick={() => window.open(getImageUrl(msg.mediaUrl), '_blank')}
                            />
                            {msg.content && <p>{msg.content}</p>}
                          </div>
                        ) : msg.type === 'voice' ? (
                          <div className="flex flex-col gap-1 min-w-[180px] md:min-w-[200px]">
                            <div className="flex items-center gap-2">
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${isMine ? 'bg-white/20' : 'bg-blue-50 dark:bg-blue-900/30'}`}>
                                <svg className={`w-4 h-4 ${isMine ? 'text-white' : 'text-blue-600'}`} fill="currentColor" viewBox="0 0 20 20"><path d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z" /></svg>
                              </div>
                              <audio 
                                src={getImageUrl(msg.mediaUrl)} 
                                controls 
                                className={`h-8 max-w-[150px] md:max-w-[180px] filter ${isMine ? 'invert' : 'dark:invert'}`} 
                              />
                            </div>
                            {msg.mediaDuration && (
                              <span className="text-[10px] opacity-70 ml-10">Vocal • {formatDuration(msg.mediaDuration)}</span>
                            )}
                          </div>
                        ) : msg.type === 'file' ? (
                          <a 
                            href={getImageUrl(msg.mediaUrl)} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className={`flex items-center gap-3 p-2 rounded-xl transition-colors ${isMine ? 'bg-black/10' : 'bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10'}`}
                          >
                            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${isMine ? 'bg-white/20' : 'bg-white dark:bg-slate-700'}`}>
                              <svg className={`w-6 h-6 ${isMine ? 'text-white' : 'text-blue-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-bold truncate text-xs">{msg.mediaName || 'Fichier'}</p>
                              <p className="text-[10px] opacity-70">{msg.mediaSize ? (msg.mediaSize / 1024).toFixed(1) + ' KB' : 'Fichier joint'}</p>
                            </div>
                          </a>
                        ) : (
                          msg.content
                        )}
                      </div>
                      <div className={`mt-1 flex items-center gap-2 px-1 ${isMine ? 'justify-end' : 'justify-start'}`}>
                        <span className="text-[10px] text-gray-400 dark:text-slate-500 font-bold mt-1 block">
                          {new Date(msg.createdAt).toLocaleString('fr-FR', {day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'})}
                        </span>
                        {isMine && (
                          <div className="flex items-center gap-0.5 ml-1">
                            {msg.readBy && msg.readBy.some(r => String(r.userId) !== String(currentUserId)) ? (
                              <svg className="w-3 h-3 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                <polyline points="20 6 9 17 4 12"></polyline>
                                <polyline points="22 6 11 17 6 12"></polyline>
                              </svg>
                            ) : (
                              <svg className="w-3 h-3 text-white/60" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                <polyline points="20 6 9 17 4 12"></polyline>
                              </svg>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
              {isTyping && (
                <div className="flex justify-start">
                  <div className="bg-white dark:bg-slate-800 px-4 py-3 rounded-2xl border border-gray-100 dark:border-slate-700 flex items-center gap-1 transition-colors">
                    <span className="w-1.5 h-1.5 bg-gray-300 dark:bg-slate-600 rounded-full animate-bounce"></span>
                    <span className="w-1.5 h-1.5 bg-gray-300 dark:bg-slate-600 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                    <span className="w-1.5 h-1.5 bg-gray-300 dark:bg-slate-600 rounded-full animate-bounce [animation-delay:0.4s]"></span>
                  </div>
                </div>
              )}
            </div>

            {/* Input Area */}
            <div className="p-4 md:p-6 bg-white dark:bg-slate-800 border-t border-gray-100 dark:border-slate-700 transition-colors">
              <div className="flex items-center gap-2 md:gap-4">
                <button 
                  onClick={() => document.getElementById('chat-file-input').click()}
                  className="p-2 text-gray-400 hover:text-blue-600 transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" /></svg>
                </button>
                <div className="flex-1 relative flex items-center gap-2">
                  {isRecording ? (
                    <div className="flex-1 flex items-center gap-2 sm:gap-4 px-2 sm:px-6 py-3 md:py-4 bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/20 rounded-2xl animate-pulse min-w-0">
                      <div className="w-2 h-2 bg-red-600 rounded-full animate-ping flex-shrink-0"></div>
                      <span className="text-red-600 dark:text-red-400 font-black text-[9px] sm:text-sm uppercase truncate flex-1">
                        Enr... {formatDuration(recordingDuration)}
                      </span>
                      <button 
                        type="button"
                        onClick={(e) => { e.stopPropagation(); setIsRecording(false); clearInterval(timerRef.current); if(mediaRecorderRef.current) mediaRecorderRef.current.stop(); audioChunksRef.current = []; }}
                        className="text-red-400 hover:text-red-600 font-black text-[9px] sm:text-[10px] uppercase tracking-widest p-1 sm:p-2 whitespace-nowrap"
                      >
                        Annuler
                      </button>
                    </div>
                  ) : (
                    <div className="flex-1 relative flex items-center">
                      <input
                        type="text"
                        placeholder="Écrivez votre message..."
                        className="w-full px-4 md:px-6 py-3 md:py-4 bg-gray-50 dark:bg-slate-900/50 border border-gray-200 dark:border-slate-700 rounded-2xl focus:ring-4 focus:ring-blue-50 dark:focus:ring-blue-900/20 transition-all outline-none font-bold text-gray-700 dark:text-slate-200 pr-10"
                        value={newMessage}
                        onChange={handleTyping}
                        onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                      />
                    </div>
                  )}
                  
                  {!isRecording && !newMessage.trim() && (
                    <button 
                      type="button"
                      onClick={(e) => { e.stopPropagation(); startRecording(); }}
                      className="p-2 md:p-4 text-gray-400 hover:text-blue-600 transition-colors flex-shrink-0"
                      title="Enregistrer un vocal"
                    >
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg>
                    </button>
                  )}
                </div>
                
                <button 
                  type="button"
                  onClick={isRecording ? (e) => { e.stopPropagation(); stopRecording(); } : handleSend}
                  disabled={!newMessage.trim() && !isRecording}
                  className={`${isRecording ? 'bg-red-600' : 'bg-blue-600'} text-white w-10 h-10 md:w-14 md:h-14 rounded-xl md:rounded-2xl flex items-center justify-center hover:opacity-90 transition-all shadow-lg disabled:opacity-50 active:scale-95 flex-shrink-0`}
                >
                  {isRecording ? (
                    <svg className="w-5 h-5 md:w-7 md:h-7" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                  ) : (
                    <svg className="w-5 h-5 md:w-6 md:h-6 rotate-90" fill="currentColor" viewBox="0 0 20 20"><path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" /></svg>
                  )}
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8 md:p-12">
            <div className="w-24 h-24 md:w-32 md:h-32 bg-white dark:bg-slate-800 rounded-[30px] md:rounded-[40px] shadow-sm flex items-center justify-center mb-6 md:mb-8 transition-colors">
              <div className="w-12 h-12 md:w-16 md:h-16 bg-blue-100 dark:bg-blue-900/30 rounded-2xl md:rounded-3xl flex items-center justify-center text-blue-600 dark:text-blue-400">
                <svg className="w-6 h-6 md:w-8 md:h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /></svg>
              </div>
            </div>
            <h3 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white mb-2">Vos Messages</h3>
            <p className="text-gray-400 dark:text-slate-500 font-bold max-w-xs mx-auto text-xs md:text-sm">Sélectionnez une conversation pour commencer à échanger avec vos collègues.</p>
            <button 
              onClick={() => setShowContacts(true)}
              className="mt-6 md:mt-8 px-6 md:px-8 py-3 md:py-4 bg-slate-900 dark:bg-blue-600 text-white rounded-xl md:rounded-2xl font-black hover:opacity-90 transition-all shadow-xl active:scale-95"
            >
              Nouveau message
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default MessengerTab;
