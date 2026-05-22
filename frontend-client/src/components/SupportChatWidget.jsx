import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import messagingService from '../services/messagingService';
import { io } from 'socket.io-client';
import { useChat } from '../contexts/ChatContext';
import { getImageUrl } from '../utils/imageUtils';

const SUGGESTED_MESSAGES = {
  "Suivi de commande": [
    "Où est ma commande ?",
    "Suivi commande #",
    "Délai de livraison ?"
  ],
  "Problème de livraison": [
    "Je n'ai pas reçu ma commande",
    "Mon colis est endommagé",
    "Le livreur n'est pas passé"
  ],
  "Question sur un produit": [
    "Disponibilité d'un produit",
    "Prix d'un produit",
    "Ce produit est-il en stock ?"
  ],
  "Retour / Réclamation": [
    "Je veux retourner un produit",
    "Produit défectueux reçu",
    "Commande incomplète"
  ],
  "Autre": [
    "Parler à un conseiller",
    "Problème avec mon compte"
  ]
};

const SupportChatWidget = () => {
  const { user: client } = useAuth();
  const { isChatOpen: isOpen, setIsChatOpen: setIsOpen } = useChat();
  const [phase, setPhase] = useState('welcome'); // 'welcome' | 'form' | 'chat' | 'rating'

  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [conversation, setConversation] = useState(null);
  const [socket, setSocket] = useState(null);
  const [isAiTyping, setIsAiTyping] = useState(false);
  const [showRole, setShowRole] = useState(false);
  const [topic, setTopic] = useState('');
  const [rating, setRating] = useState({
    firstTime: null,
    issueResolved: null,
    satisfiedDelivery: null,
    thumbsUp: null,
    comment: ''
  });
  const scrollRef = useRef(null);
  const fileInputRef = useRef(null);
  const [showAttachmentMenu, setShowAttachmentMenu] = useState(false);
  const [formError, setFormError] = useState('');

  // 🔹 Check for existing active conversation on mount
  useEffect(() => {
    const checkExistingChat = async () => {
      if (client) {
        try {
          const activeConv = await messagingService.checkSupportChat();
          if (activeConv) {
            console.log("♻️ [SUPPORT_WIDGET] Resuming existing conversation:", activeConv._id);
            setConversation(activeConv);
            setPhase('chat');
            const history = await messagingService.getMessages(activeConv._id);
            setMessages(history);
          }
        } catch (err) {
          console.log("No active support session found.");
        }
      }
    };
    checkExistingChat();
  }, [client]);

  // Initialize socket and load conversation when opened
  useEffect(() => {
    if (isOpen && client && phase === 'chat') {
      const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
      const socketUrl = apiUrl.replace(/\/api\/?$/, '');
      
      const newSocket = io(`${socketUrl}/messaging`, {
        withCredentials: true,
        transports: ['websocket'],
        query: { tokenType: 'client' }
      });

      setSocket(newSocket);

      const initChat = async () => {
        try {
          if (!conversation) {
            setIsAiTyping(true);
            const supportConv = await messagingService.initSupportChat(topic);
            if (supportConv) {
              setConversation(supportConv);
              newSocket.emit('join_conversation', supportConv._id);
              const history = await messagingService.getMessages(supportConv._id);
              setMessages(history);
            }
            setIsAiTyping(false);
          } else {
            // Resuming: already have conversation, just join room
            newSocket.emit('join_conversation', conversation._id);
          }
        } catch (err) {
          console.error("❌ [SUPPORT_WIDGET] Error initializing chat:", err);
          setIsAiTyping(false);
        }
      };

      initChat();

      newSocket.on('new_message', (msg) => {
        setMessages(prev => [...prev, msg]);
        if (msg.senderModel === 'AI') setIsAiTyping(false);
      });

      newSocket.on('message_notification', ({ conversationId: msgConvId, message: msg }) => {
        // Fallback if the client is not yet in the room or to ensure consistency
        if (conversation && msgConvId === conversation._id) {
          setMessages(prev => {
             // Avoid duplicates if new_message also fired
             if (prev.find(m => m._id === msg._id)) return prev;
             return [...prev, msg];
          });
          if (msg.senderModel === 'AI') setIsAiTyping(false);
        }
      });

      newSocket.on('ai_typing', () => setIsAiTyping(true));
      newSocket.on('ai_stop_typing', () => setIsAiTyping(false));

      // 🌊 Handle Streaming
      newSocket.on('ai_response_chunk', ({ chunk }) => {
        setIsAiTyping(false);
        setMessages(prev => {
          const lastMsg = prev[prev.length - 1];
          if (lastMsg && lastMsg.senderModel === 'AI' && lastMsg.isStreaming) {
            // Append to existing stream message
            const updated = [...prev];
            updated[updated.length - 1] = {
              ...lastMsg,
              content: lastMsg.content + chunk
            };
            return updated;
          } else {
            // Start new stream message
            return [...prev, {
              _id: 'streaming-ai-msg',
              senderId: 'ai-assistant', // Explicit ID to avoid isMine being true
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
      });

      newSocket.on('ai_response_complete', ({ message }) => {
        setMessages(prev => {
          // Remove the streaming message and add the final one
          const filtered = prev.filter(m => m._id !== 'streaming-ai-msg');
          // Check if message already exists (to avoid race conditions)
          if (filtered.find(m => m._id === message._id)) return filtered;
          return [...filtered, message];
        });
        setIsAiTyping(false);
      });

      return () => newSocket.disconnect();
    }
  }, [isOpen, client, phase]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = () => {
    if (!newMessage.trim() || !socket || !conversation) return;
    socket.emit('send_message', {
      conversationId: conversation._id,
      content: newMessage,
      type: 'text'
    });
    setNewMessage('');
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file || !socket || !conversation) return;

    try {
      setIsAiTyping(true); // Reuse typing state as loading
      const uploadRes = await messagingService.uploadMedia(file);
      
      const type = file.type.startsWith('image/') ? 'image' : 'file';
      
      socket.emit('send_message', {
        conversationId: conversation._id,
        content: uploadRes.url, // For images, content is the URL
        type,
        mediaUrl: uploadRes.url,
        mediaName: uploadRes.name,
        mediaMimeType: uploadRes.type,
        mediaSize: uploadRes.size
      });
      
      setShowAttachmentMenu(false);
      setIsAiTyping(false);
    } catch (err) {
      console.error("❌ [SUPPORT_WIDGET] File upload error:", err);
      setIsAiTyping(false);
    }
  };

  const startForm = () => setPhase('form');
  
  const startChat = () => {
    if (!topic) {
      setFormError('le champ est obligatoire');
      return;
    }
    setFormError('');
    setPhase('chat');
  };

  const handleSuggestionClick = (suggestion) => {
    setNewMessage(suggestion.label);
  };

  const endChat = async () => {
    if (conversation) {
      await messagingService.closeSupportChat(conversation._id);
    }
    setPhase('rating');
  };

  const submitRating = async () => {
    if (conversation) {
      await messagingService.rateSupportChat(conversation._id, rating);
    }
    setIsOpen(false);
    // Reset for next time
    setTimeout(() => {
      setPhase('welcome');
      setMessages([]);
      setConversation(null);
      setTopic('');
      setRating({
        firstTime: null,
        issueResolved: null,
        satisfiedDelivery: null,
        thumbsUp: null,
        comment: ''
      });
    }, 500);
  };

  if (!client) return null;

  return (
    <div className="fixed bottom-6 right-6 z-[3000] font-sans">
      {/* FAB Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="w-16 h-16 bg-blue-600 rounded-full shadow-2xl flex items-center justify-center text-white hover:bg-blue-700 transition-all hover:scale-110 active:scale-95 group"
        >
          <div className="relative">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
            </svg>
            <span className="absolute -top-3 -right-3 bg-red-500 text-white text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center border-2 border-white">1</span>
          </div>
        </button>
      )}

      {/* Chat Panel */}
      {isOpen && (
        <div className="fixed bottom-0 right-0 sm:bottom-6 sm:right-6 w-full sm:w-[380px] h-full sm:h-[600px] sm:max-h-[85vh] bg-white sm:rounded-[2rem] shadow-[0_20px_50px_rgba(0,0,0,0.15)] flex flex-col overflow-hidden animate-in slide-in-from-bottom-10 duration-300 border border-gray-100 z-[3001]">
          
          {/* HEADER - Pill Style */}
          <div className={`p-4 flex items-center justify-between ${phase === 'chat' ? 'border-b border-gray-50' : ''}`}>
             {/* Centered Pill */}
             <div className="flex-1 flex justify-center">
               <div 
                 onClick={() => setShowRole(!showRole)}
                 className={`bg-gray-50 rounded-full flex items-center gap-2.5 cursor-pointer hover:bg-gray-100 transition-all duration-300 border border-gray-100 ${showRole ? 'py-2.5 px-5' : 'py-2 px-4'}`}
               >
                 {/* Avatar */}
                 <div className="relative flex-shrink-0">
                   <div className={`rounded-full overflow-hidden transition-all duration-300 ${showRole ? 'w-10 h-10' : 'w-8 h-8'}`}>
                     <img src="/assets/sami-avatar.png" alt="Sami" className="w-full h-full object-cover" />
                   </div>
                   <span className="absolute top-0 right-0 w-2.5 h-2.5 bg-green-500 border-[1.5px] border-white rounded-full"></span>
                   
                   {/* Blue Chat Icon (expanded only) */}
                   {showRole && (
                     <div className="absolute -bottom-0.5 -left-1 w-5 h-5 bg-blue-600 rounded-full flex items-center justify-center text-white shadow-sm">
                       <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7z" /></svg>
                     </div>
                   )}
                 </div>
                 
                 {/* Name & Role */}
                 <div className="text-left">
                   <h3 className="font-black text-slate-900 text-[12px] sm:text-[13px] leading-tight">Sami</h3>
                   {showRole && (
                     <p className="text-[8px] sm:text-[9px] text-slate-400 font-bold tracking-wide mt-0.5">Administrateur Platforme</p>
                   )}
                 </div>
               </div>
             </div>
             
             {/* Close Button */}
             <button 
               onClick={() => setIsOpen(false)} 
               className="text-slate-300 hover:text-slate-900 transition-colors flex-shrink-0"
             >
               <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>
             </button>
          </div>

          {/* CONTENT AREA */}
          <div className="flex-1 overflow-hidden flex flex-col">
            
            {/* PHASE 1: WELCOME */}
            {phase === 'welcome' && (
              <div className="flex-1 flex flex-col items-center justify-center p-10 text-center">
                <div className="w-24 h-24 bg-blue-600 rounded-[2.5rem] flex items-center justify-center text-white text-4xl shadow-xl shadow-blue-200 mb-8 animate-pulse">
                  👋
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 mb-4 leading-tight">
                  Bienvenue sur PLATFORM.cloud Support
                </h2>
                <p className="text-slate-500 text-sm sm:font-medium mb-10 px-4">
                  Comment pouvons-nous vous aider aujourd'hui ? Je suis Sami, votre assistant dédié.
                </p>
                <button 
                  onClick={startForm}
                  className="w-full bg-blue-600 text-white py-4 rounded-2xl font-black text-base sm:text-lg shadow-lg shadow-blue-100 hover:bg-blue-700 hover:-translate-y-1 transition-all active:scale-95"
                >
                  Commencer le chat
                </button>
                <p className="mt-8 text-[10px] font-black text-slate-300 uppercase tracking-widest">
                  Powered by PLATFORM.cloud
                </p>
              </div>
            )}

            {/* PHASE 2: PRE-CHAT FORM */}
            {phase === 'form' && (
              <div className="flex-1 flex flex-col overflow-hidden">
                <div className="flex-1 p-8 space-y-6 overflow-y-auto custom-scrollbar">
                  <div>
                    <label className="text-[10px] sm:text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Votre Nom</label>
                    <input 
                      type="text" 
                      readOnly 
                      value={client?.prenom + ' ' + client?.nom}
                      className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-3 sm:py-4 font-bold text-slate-900 text-[12px] sm:text-sm focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] sm:text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Email</label>
                    <input 
                      type="email" 
                      readOnly 
                      value={client?.email}
                      className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-3 sm:py-4 font-bold text-slate-900 text-[12px] sm:text-sm focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] sm:text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Sujet de votre demande</label>
                    <div className="relative group">
                      <select 
                        value={topic}
                        onChange={(e) => {
                          setTopic(e.target.value);
                          if (e.target.value) setFormError('');
                        }}
                        style={{ minHeight: '48px', WebkitAppearance: 'none', MozAppearance: 'none' }}
                        className={`w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-3 sm:py-4 pr-12 font-bold text-slate-900 text-[12px] sm:text-sm focus:ring-2 focus:outline-none transition-all cursor-pointer block ${formError ? 'ring-2 ring-red-500' : 'focus:ring-blue-100 hover:bg-slate-100'}`}
                      >
                        <option value="">-- choisir un sujet --</option>
                        <option value="Suivi de commande">📦 Suivi de commande</option>
                        <option value="Problème de livraison">🚚 Problème de livraison</option>
                        <option value="Question sur un produit">🛒 Question sur un produit</option>
                        <option value="Retour / Réclamation">⚠️ Retour / Réclamation</option>
                        <option value="Autre">💬 Autre</option>
                      </select>
                      <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 group-hover:text-slate-600 transition-colors">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" /></svg>
                      </div>
                    </div>
                    {formError && (
                      <p className="text-red-500 text-[10px] font-black uppercase mt-2 px-2 animate-pulse">{formError}</p>
                    )}
                  </div>
                </div>
                <div className="p-6 bg-white border-t border-gray-50 shadow-[0_-10px_20px_rgba(0,0,0,0.02)]">
                  <button 
                    onClick={startChat}
                    className="w-full bg-blue-600 text-white py-4 rounded-2xl font-black text-base shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all active:scale-95"
                  >
                    Démarrer le chat
                  </button>
                </div>
              </div>
            )}

            {/* PHASE 3: LIVE CHAT */}
            {phase === 'chat' && (
              <>
                <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/30 custom-scrollbar">
                  {messages.filter(msg => msg.senderModel !== 'system' && !msg.isSystem).map((msg, idx) => {
                    const isAi = msg.senderModel === 'AI';
                    const isMine = msg.senderId && (msg.senderId === client?.id || msg.senderId === client?._id);

                    return (
                      <div key={idx} className={`flex items-end gap-2 ${isMine ? 'flex-row-reverse' : 'flex-row'}`}>
                        {!isMine && (
                          <div className="w-8 h-8 rounded-full overflow-hidden flex-shrink-0 border border-gray-100 shadow-sm mb-5">
                            <img src="/assets/sami-avatar.png" alt="Sami" className="w-full h-full object-cover" />
                          </div>
                        )}
                        <div className={`flex flex-col ${isMine ? 'items-end' : 'items-start'} max-w-[85%]`}>
                          <div className={`p-3 sm:p-4 rounded-[1.2rem] sm:rounded-[1.5rem] text-[12px] sm:text-[13px] font-bold shadow-sm whitespace-pre-wrap break-words ${
                            isMine 
                              ? 'bg-blue-600 text-white rounded-br-none' 
                              : isAi
                                ? 'bg-white border border-blue-100 text-slate-800 rounded-bl-none'
                                : 'bg-white text-slate-800 border border-slate-100 rounded-bl-none'
                          }`}>
                            {msg.type === 'image' ? (
                              <img src={getImageUrl(msg.mediaUrl)} alt="Sent" className="max-w-full rounded-xl" />
                            ) : msg.type === 'file' ? (
                              <a href={getImageUrl(msg.mediaUrl)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-blue-500 underline">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                                {msg.mediaName || 'Fichier'}
                              </a>
                            ) : (
                              msg.content
                            )}
                          </div>
                          <span className={`text-[9px] font-black text-slate-300 uppercase mt-1 px-1 ${isMine ? 'text-right' : 'text-left'}`}>
                            {new Date(msg.createdAt).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                  {isAiTyping && (
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full overflow-hidden flex-shrink-0 border border-gray-100 shadow-sm">
                        <img src="/assets/sami-avatar.png" alt="Sami" className="w-full h-full object-cover" />
                      </div>
                      <div className="flex gap-1 p-3 bg-white border border-blue-100 w-12 rounded-full justify-center shadow-sm">
                        <div className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce"></div>
                        <div className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce [animation-delay:0.2s]"></div>
                        <div className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce [animation-delay:0.4s]"></div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Suggested Messages Chips */}
                {phase === 'chat' && conversation?.metadata?.conversationMode === 'bot' && (
                  <div className="flex flex-col gap-3 px-6 py-4 bg-white/80 backdrop-blur-sm border-t border-gray-50">
                    {/* Initial Topic Suggestions (shown only before first user message) */}
                    {!messages.some(m => (m.senderId === client?.id || m.senderId === client?._id) && m.senderModel !== 'AI') && messages.length > 0 && SUGGESTED_MESSAGES[topic] && (
                      <div className="flex flex-wrap gap-2">
                        {SUGGESTED_MESSAGES[topic].map((sug, i) => (
                          <button
                            key={i}
                            onClick={() => handleSuggestionClick({ label: sug })}
                            className="px-3 py-1.5 bg-blue-50 text-blue-600 rounded-full text-[10px] sm:text-[11px] font-black hover:bg-blue-100 transition-all border border-blue-100 shadow-sm whitespace-nowrap active:scale-95"
                          >
                            {sug}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Persistent 'Parler à un responsable' button - ALWAYS SHOWN */}
                    <div className="flex">
                      <button
                        onClick={() => handleSuggestionClick({ label: "Je veux parler à un responsable" })}
                        className="px-3 py-1.5 bg-indigo-50 text-indigo-600 rounded-full text-[10px] sm:text-[11px] font-black hover:bg-indigo-100 transition-all border border-indigo-100 shadow-sm whitespace-nowrap active:scale-95 flex items-center gap-2"
                      >
                        <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full"></span>
                        Je veux parler à un responsable
                      </button>
                    </div>
                  </div>
                )}
                
                {/* Chat Input */}
                <div className="p-3 sm:p-4 bg-white border-t border-gray-100 flex flex-col gap-2 sm:gap-3 relative">
                  {/* Attachment Menu */}
                  {showAttachmentMenu && (
                    <div className="absolute bottom-full left-4 mb-2 w-48 bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden z-50 animate-in fade-in slide-in-from-bottom-2">
                      <button 
                        onClick={() => fileInputRef.current?.click()}
                        className="w-full flex items-center gap-3 px-4 py-4 hover:bg-slate-50 transition-colors text-left"
                      >
                        <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600">
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                        </div>
                        <span className="text-sm font-bold text-slate-700">Envoyer un fichier</span>
                      </button>
                      <button 
                        onClick={() => fileInputRef.current?.click()} // Simplified for demo
                        className="w-full flex items-center gap-3 px-4 py-4 hover:bg-slate-50 transition-colors text-left border-t border-slate-50"
                      >
                        <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600">
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                        </div>
                        <span className="text-sm font-bold text-slate-700">Capture d'écran</span>
                      </button>
                    </div>
                  )}
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    className="hidden" 
                    onChange={handleFileUpload}
                  />
                  <div className="flex items-end gap-1 sm:gap-2 bg-slate-50 rounded-2xl px-2 sm:px-4 py-1 sm:py-1.5 border border-slate-100 focus-within:border-blue-200 transition-all">
                    <button 
                      onClick={() => setShowAttachmentMenu(!showAttachmentMenu)}
                      className={`p-2 rounded-xl transition-all flex-shrink-0 mb-1 ${showAttachmentMenu ? 'bg-slate-200 text-slate-600' : 'text-slate-400 hover:bg-slate-100'}`}
                    >
                      <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                    </button>
                    <textarea
                      placeholder="Tapez votre message..."
                      rows="1"
                      className="flex-1 bg-transparent border-none focus:ring-0 text-[12px] sm:text-[13px] font-bold py-3 sm:py-3.5 min-w-0 resize-none max-h-32 custom-scrollbar"
                      value={newMessage}
                      onChange={(e) => {
                        setNewMessage(e.target.value);
                        e.target.style.height = 'auto';
                        e.target.style.height = e.target.scrollHeight + 'px';
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSend();
                          e.target.style.height = 'auto';
                        }
                      }}
                    />
                    <button onClick={handleSend} className="bg-blue-600 text-white p-2 sm:p-2.5 rounded-xl transition-all shadow-md shadow-blue-100 hover:bg-blue-700 active:scale-90 flex-shrink-0 mb-1">
                      <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="currentColor" viewBox="0 0 20 20"><path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" /></svg>
                    </button>
                  </div>
                  <button 
                    onClick={endChat}
                    className="text-[10px] font-black text-red-500 uppercase tracking-widest self-center hover:underline pt-1"
                  >
                    Terminer le chat
                  </button>
                </div>
              </>
            )}

            {/* PHASE 4: RATING */}
            {phase === 'rating' && (
              <div className="flex-1 p-8 flex flex-col overflow-y-auto custom-scrollbar">
                <div className="text-center mb-8">
                  <div className="text-4xl mb-4">🏆</div>
                  <h3 className="text-xl font-black text-slate-900 mb-2">Merci pour votre confiance !</h3>
                  <p className="text-sm text-slate-500 font-medium">Votre avis nous aide à nous améliorer.</p>
                </div>

                <div className="space-y-6">
                  {/* Q1 */}
                  <div>
                    <p className="text-[11px] font-black text-slate-400 uppercase mb-3">Est-ce votre premier chat ?</p>
                    <div className="flex gap-4">
                      {['Oui', 'Non'].map(opt => (
                        <button 
                          key={opt}
                          onClick={() => setRating(r => ({ ...r, firstTime: opt === 'Oui' }))}
                          className={`flex-1 py-3 rounded-xl font-bold text-sm border transition-all ${rating.firstTime === (opt === 'Oui') ? 'bg-blue-600 border-blue-600 text-white' : 'bg-slate-50 border-slate-100 text-slate-600'}`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Q2 */}
                  <div>
                    <p className="text-[11px] font-black text-slate-400 uppercase mb-3">Problème résolu ?</p>
                    <div className="flex gap-4">
                      {['Oui', 'Non'].map(opt => (
                        <button 
                          key={opt}
                          onClick={() => setRating(r => ({ ...r, issueResolved: opt === 'Oui' }))}
                          className={`flex-1 py-3 rounded-xl font-bold text-sm border transition-all ${rating.issueResolved === (opt === 'Oui') ? 'bg-blue-600 border-blue-600 text-white' : 'bg-slate-50 border-slate-100 text-slate-600'}`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Thumbs Up/Down */}
                  <div>
                    <p className="text-[11px] font-black text-slate-400 uppercase mb-3">Évaluation globale</p>
                    <div className="flex gap-4">
                      <button 
                        onClick={() => setRating(r => ({ ...r, thumbsUp: true }))}
                        className={`flex-1 py-4 rounded-2xl text-2xl border transition-all ${rating.thumbsUp === true ? 'bg-green-50 border-green-200' : 'bg-slate-50 border-slate-100'}`}
                      >
                        👍
                      </button>
                      <button 
                        onClick={() => setRating(r => ({ ...r, thumbsUp: false }))}
                        className={`flex-1 py-4 rounded-2xl text-2xl border transition-all ${rating.thumbsUp === false ? 'bg-red-50 border-red-200' : 'bg-slate-50 border-slate-100'}`}
                      >
                        👎
                      </button>
                    </div>
                  </div>

                  <textarea 
                    placeholder="Un commentaire supplémentaire ?"
                    className="w-full bg-slate-50 border-none rounded-2xl p-5 font-bold text-slate-900 min-h-[100px]"
                    value={rating.comment}
                    onChange={(e) => setRating(r => ({ ...r, comment: e.target.value }))}
                  />

                  <button 
                    onClick={submitRating}
                    className="w-full bg-slate-900 text-white py-5 rounded-2xl font-black text-lg shadow-lg hover:bg-black transition-all active:scale-95"
                  >
                    Soumettre mon avis
                  </button>
                </div>
              </div>
            )}

          </div>
        </div>
      )}
    </div>
  );
};

export default SupportChatWidget;
