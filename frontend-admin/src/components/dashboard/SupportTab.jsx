import React, { useState, useEffect, useRef } from 'react';
import messagingService from '../../services/messagingService';
import { io } from 'socket.io-client';
import { getImageUrl } from '../../utils/imageUtils';

const SupportTab = ({ initialConversationId }) => {
  const [conversations, setConversations] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [socket, setSocket] = useState(null);
  const scrollRef = useRef(null);
  const [sidebarTab, setSidebarTab] = useState('active');

  useEffect(() => {
    const loadSupportConvs = async () => {
      try {
        const data = await messagingService.getSupportConversations();
        setConversations(data);
        
        // Auto-select if initialConversationId is provided
        if (initialConversationId) {
          const target = data.find(c => c._id === initialConversationId);
          if (target) {
            setActiveConversation(target);
          }
        }
      } catch (err) {
        console.error("Error loading support conversations:", err);
      }
    };

    loadSupportConvs();

    const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
    const socketUrl = apiUrl.replace(/\/api\/?$/, '');
    
    const newSocket = io(`${socketUrl}/messaging`, {
      withCredentials: true,
      transports: ['websocket'],
      query: { tokenType: 'staff' }
    });
    setSocket(newSocket);

    newSocket.on('new_message', (msg) => {
      setMessages(prev => [...prev, msg]);
      // Update last message in conversation list
      setConversations(prev => {
        const exists = prev.find(c => c._id === msg.conversationId);
        if (exists) {
          return prev.map(c => 
            c._id === msg.conversationId 
              ? { ...c, lastMessage: { content: msg.content, createdAt: msg.createdAt } } 
              : c
          );
        } else {
          messagingService.getSupportConversations().then(data => setConversations(data));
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
              ? { ...c, lastMessage: { content: message.content, createdAt: message.createdAt } } 
              : c
          );
        } else {
          messagingService.getSupportConversations().then(data => setConversations(data));
          return prev;
        }
      });
    });

    newSocket.on('escalation_needed', ({ conversationId, topic }) => {
      console.log(`🚩 ESCALATION REQUIRED for ${conversationId} on topic ${topic}`);
      // Show alert or update conversation list
      messagingService.getSupportConversations().then(data => setConversations(data));
      // Optional: Play sound or show toast
    });

    newSocket.on('mode_changed', ({ conversationId, mode }) => {
      setConversations(prev => prev.map(c => 
        c._id === conversationId 
          ? { ...c, metadata: { ...c.metadata, conversationMode: mode } }
          : c
      ));
      setActiveConversation(prev => {
        if (prev?._id === conversationId) {
          return { ...prev, metadata: { ...prev.metadata, conversationMode: mode } };
        }
        return prev;
      });
    });

    return () => newSocket.disconnect();
  }, []);

  useEffect(() => {
    if (activeConversation && socket) {
      const loadMessages = async () => {
        const history = await messagingService.getMessages(activeConversation._id);
        setMessages(history);
        socket.emit('join_conversation', activeConversation._id);
      };
      loadMessages();
    }
  }, [activeConversation, socket]);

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
  }, [messages]);

  const handleSend = () => {
    if (!newMessage.trim() || !socket || !activeConversation) return;

    socket.emit('send_message', {
      conversationId: activeConversation._id,
      content: newMessage,
      type: 'text'
    });

    // Optimistic: switch to human mode immediately
    if (activeConversation.metadata?.conversationMode !== 'human') {
      setActiveConversation(prev => ({
        ...prev,
        metadata: { ...prev.metadata, conversationMode: 'human' }
      }));
    }

    setNewMessage('');
  };

  const handleReturnToBot = () => {
    if (!socket || !activeConversation) return;
    socket.emit('return_to_bot', { conversationId: activeConversation._id });
    // Optimistic update
    setActiveConversation(prev => ({
      ...prev,
      metadata: { 
        ...prev.metadata, 
        conversationMode: 'bot',
        escalatedAt: null // Clear escalation flag when returning to bot
      }
    }));
  };


  const filteredConversations = conversations.filter(conv => {
    const isClosed = conv.metadata?.status === 'closed';
    return sidebarTab === 'active' ? !isClosed : isClosed;
  });

  return (
    <div className="flex h-[600px] bg-white dark:bg-slate-800 rounded-3xl shadow-xl overflow-hidden border border-gray-100 dark:border-slate-700 transition-colors">
      {/* Sidebar - Visible on Desktop, Hidden on Mobile if conversation active */}
      <div className={`w-full md:w-1/3 border-r border-gray-100 dark:border-slate-700 flex flex-col ${activeConversation ? 'hidden md:flex' : 'flex'}`}>
        <div className="p-6 border-b border-gray-100 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-900/10">
          <h2 className="text-xl font-black text-slate-900 dark:text-white">Support Client</h2>
          <div className="flex gap-2 mt-4 bg-gray-105 dark:bg-slate-800 p-1 rounded-xl">
            <button
              onClick={() => setSidebarTab('active')}
              className={`flex-1 py-2 text-xs font-black rounded-lg transition-all ${sidebarTab === 'active' ? 'bg-white dark:bg-slate-750 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
            >
              En cours
            </button>
            <button
              onClick={() => setSidebarTab('resolved')}
              className={`flex-1 py-2 text-xs font-black rounded-lg transition-all ${sidebarTab === 'resolved' ? 'bg-white dark:bg-slate-750 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
            >
              Résolus & Avis
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {filteredConversations.length === 0 ? (
            <div className="p-10 text-center text-gray-400">
              <p className="text-xs font-bold">Aucun ticket dans cette catégorie.</p>
            </div>
          ) : (
            filteredConversations.map((conv) => (
              <div
                key={conv._id}
                onClick={() => setActiveConversation(conv)}
                className={`p-4 border-b border-gray-50 dark:border-slate-700/50 cursor-pointer transition-all hover:bg-blue-50/50 dark:hover:bg-blue-900/10 ${
                  activeConversation?._id === conv._id ? 'bg-blue-50 dark:bg-blue-900/20 border-l-4 border-l-blue-600' : ''
                }`}
              >
                <div className="flex justify-between items-start mb-1">
                  <span className="font-black text-sm text-slate-800 dark:text-slate-100">
                    {conv.metadata?.clientUsername || conv.metadata?.clientName}
                  </span>
                  <span className="text-[10px] text-gray-400 dark:text-slate-500 font-bold">
                    {new Date(conv.updatedAt).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <div className="flex items-center gap-2 mb-1">
                  {conv.metadata?.clientPhone && (
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold flex items-center gap-1">
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                      {conv.metadata.clientPhone}
                    </span>
                  )}
                  <span className="text-[10px] text-gray-400 dark:text-slate-500 font-medium truncate">{conv.metadata?.clientEmail}</span>
                </div>
                <p className="text-xs text-gray-500 dark:text-slate-400 font-medium truncate">
                  {conv.lastMessage?.content || "Nouvelle conversation"}
                </p>

                {conv.metadata?.rating && (
                  <div className="mt-2 p-2 bg-indigo-50/50 dark:bg-slate-900/40 rounded-xl border border-indigo-100/30 dark:border-slate-700/30 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-xs">
                        {conv.metadata.rating.thumbsUp === true ? '👍' : conv.metadata.rating.thumbsUp === false ? '👎' : '💬'}
                      </span>
                      <span className="text-[10px] text-indigo-700 dark:text-indigo-400 font-bold truncate">
                        {conv.metadata.rating.comment || 'Évalué sans commentaire'}
                      </span>
                    </div>
                    <span className="text-[9px] bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400 font-black px-1.5 py-0.5 rounded-md uppercase shrink-0">
                      Avis
                    </span>
                  </div>
                )}

                <div className="mt-2 flex gap-2">
                  <span className={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase ${
                    conv.metadata?.status === 'closed' 
                      ? 'bg-gray-100 text-gray-500' 
                      : 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400'
                  }`}>
                    {conv.metadata?.status === 'closed' ? 'Fermé' : 'Ouvert'}
                  </span>
                  {conv.metadata?.topic && (
                    <span className="bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 text-[9px] font-black px-2 py-0.5 rounded-full uppercase">
                      {conv.metadata.topic}
                    </span>
                  )}
                  {conv.metadata?.escalatedAt && conv.metadata?.status !== 'closed' && (
                    <span className="bg-red-100 text-red-700 text-[9px] font-black px-2 py-0.5 rounded-full uppercase animate-pulse">
                      Aide requise
                    </span>
                  )}
                  {conv.metadata?.conversationMode === 'human' && conv.metadata?.status !== 'closed' && (
                    <span className="bg-orange-100 text-orange-600 text-[9px] font-black px-2 py-0.5 rounded-full uppercase">
                      👤 Agent
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Chat Area - Visible on Desktop, Hidden on Mobile if no conversation active */}
      <div className={`flex-1 flex flex-col bg-gray-50/30 dark:bg-slate-900/20 ${!activeConversation ? 'hidden md:flex' : 'flex'}`}>
        {activeConversation ? (
          <>
            {/* Chat Header */}
            <div className="p-4 bg-white dark:bg-slate-800 border-b border-gray-100 dark:border-slate-700 flex items-center justify-between transition-colors">
              <div className="flex items-center gap-3">
                {/* Back Button for Mobile */}
                <button 
                  onClick={() => setActiveConversation(null)}
                  className="md:hidden p-2 text-slate-400 hover:text-slate-600 transition-colors mr-1"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
                </button>
                <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-xl flex items-center justify-center text-blue-600 dark:text-blue-400 font-black">
                  {activeConversation.metadata?.clientName?.charAt(0)}
                </div>
                <div>
                  <h3 className="font-black text-sm text-slate-900 dark:text-white">
                    {activeConversation.metadata?.clientUsername || activeConversation.metadata?.clientName}
                  </h3>
                  <div className="flex items-center gap-2 mt-0.5">
                    {activeConversation.metadata?.clientPhone && (
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold flex items-center gap-1">
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                        {activeConversation.metadata.clientPhone}
                      </span>
                    )}
                    <p className="text-[10px] text-gray-400 dark:text-slate-500 font-bold">{activeConversation.metadata?.clientEmail}</p>
                    {activeConversation.metadata?.topic && (
                      <span className="text-[10px] text-blue-500 font-black">• {activeConversation.metadata.topic}</span>
                    )}
                    <span className={`ml-1 text-[9px] font-black px-2 py-0.5 rounded-full uppercase ${
                      activeConversation.metadata?.conversationMode === 'human'
                        ? 'bg-orange-100 text-orange-600'
                        : 'bg-emerald-100 text-emerald-600'
                    }`}>
                      {activeConversation.metadata?.conversationMode === 'human' ? '👤 Agent' : '🤖 Bot'}
                    </span>
                  </div>
                </div>
              </div>
              
              {activeConversation.metadata?.status !== 'closed' && (
                <div className="flex gap-2">
                  {(activeConversation.metadata?.conversationMode === 'human' || activeConversation.metadata?.escalatedAt) && (
                    <button 
                      onClick={handleReturnToBot}
                      className="text-[10px] font-black text-blue-500 hover:text-blue-700 uppercase tracking-widest bg-blue-50 dark:bg-blue-900/10 px-3 py-2 rounded-xl transition-all"
                    >
                      🤖 Retourner au Bot
                    </button>
                  )}
                </div>
              )}
            </div>

            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 custom-scrollbar">
              {activeConversation.metadata?.status === 'closed' && (
                <div className="bg-indigo-50/50 dark:bg-slate-900/60 border border-indigo-100/60 dark:border-slate-700/50 p-5 rounded-3xl mb-6 shadow-sm">
                  <h4 className="text-sm font-black text-slate-800 dark:text-slate-200 mb-3 flex items-center gap-2">
                    📊 Évaluation de l'assistance par le client
                  </h4>
                  {activeConversation.metadata.rating && (
                    activeConversation.metadata.rating.firstTime !== null ||
                    activeConversation.metadata.rating.issueResolved !== null ||
                    activeConversation.metadata.rating.satisfiedDelivery !== null ||
                    activeConversation.metadata.rating.thumbsUp !== null ||
                    activeConversation.metadata.rating.comment
                  ) ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div className="bg-white dark:bg-slate-800 p-3 rounded-2xl border border-gray-100 dark:border-slate-700">
                          <span className="text-[10px] text-gray-400 dark:text-slate-500 block uppercase tracking-wider font-bold">1er chat ?</span>
                          <span className="text-xs font-extrabold text-slate-700 dark:text-slate-300">
                            {activeConversation.metadata.rating.firstTime === true ? '✅ Oui' : activeConversation.metadata.rating.firstTime === false ? '❌ Non' : '—'}
                          </span>
                        </div>
                        <div className="bg-white dark:bg-slate-800 p-3 rounded-2xl border border-gray-100 dark:border-slate-700">
                          <span className="text-[10px] text-gray-400 dark:text-slate-500 block uppercase tracking-wider font-bold">Résolu ?</span>
                          <span className="text-xs font-extrabold text-slate-700 dark:text-slate-300">
                            {activeConversation.metadata.rating.issueResolved === true ? '✅ Oui' : activeConversation.metadata.rating.issueResolved === false ? '❌ Non' : '—'}
                          </span>
                        </div>
                        <div className="bg-white dark:bg-slate-800 p-3 rounded-2xl border border-gray-100 dark:border-slate-700">
                          <span className="text-[10px] text-gray-400 dark:text-slate-500 block uppercase tracking-wider font-bold">Livraison ?</span>
                          <span className="text-xs font-extrabold text-slate-700 dark:text-slate-300">
                            {activeConversation.metadata.rating.satisfiedDelivery === true ? '✅ Oui' : activeConversation.metadata.rating.satisfiedDelivery === false ? '❌ Non' : '—'}
                          </span>
                        </div>
                        <div className="bg-white dark:bg-slate-800 p-3 rounded-2xl border border-gray-100 dark:border-slate-700 flex items-center justify-between">
                          <div>
                            <span className="text-[10px] text-gray-400 dark:text-slate-500 block uppercase tracking-wider font-bold">Avis</span>
                            <span className="text-xs font-extrabold text-slate-700 dark:text-slate-300">
                              {activeConversation.metadata.rating.thumbsUp === true ? 'Satisfait' : activeConversation.metadata.rating.thumbsUp === false ? 'Insatisfait' : '—'}
                            </span>
                          </div>
                          <span className="text-xl">
                            {activeConversation.metadata.rating.thumbsUp === true ? '👍' : activeConversation.metadata.rating.thumbsUp === false ? '👎' : ''}
                          </span>
                        </div>
                      </div>
                      {activeConversation.metadata.rating.comment && (
                        <div className="bg-white dark:bg-slate-800 p-3 rounded-2xl border border-gray-100 dark:border-slate-700">
                          <span className="text-[10px] text-gray-400 dark:text-slate-500 block uppercase tracking-wider font-bold mb-1">Commentaire</span>
                          <p className="text-xs font-semibold italic text-slate-600 dark:text-slate-400">
                            "{activeConversation.metadata.rating.comment}"
                          </p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-400 dark:text-slate-500 italic">Aucune évaluation détaillée n'a été saisie par le client.</p>
                  )}
                </div>
              )}
              {messages.map((msg, idx) => {
                // In SupportTab (Staff view), Staff and AI are on the right, Clients and PDVs are on the left
                const isAi = msg.senderModel === 'AI';
                const isStaff = msg.senderModel === 'Utilisateur' && msg.senderRole !== 'pdv' && msg.senderRole !== 'client';
                const isRightSide = isStaff || isAi;

                return (
                  <div key={idx} className={`flex ${isRightSide ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[85%] md:max-w-[70%] p-3 md:p-4 rounded-2xl shadow-sm text-sm font-bold ${
                      isStaff
                        ? 'bg-slate-900 dark:bg-blue-600 text-white rounded-br-none'
                        : isAi
                          ? 'bg-violet-600 text-white border border-violet-500 rounded-br-none'
                          : 'bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 border border-gray-100 dark:border-slate-700 rounded-bl-none'
                    }`}>
                      {isAi && (
                        <div className="flex items-center gap-1.5 mb-1.5 text-[10px] font-black text-violet-200 uppercase tracking-widest">
                          <span className="text-sm">🤖</span> Assistant IA
                        </div>
                      )}
                      {msg.type === 'image' ? (
                        <img src={getImageUrl(msg.mediaUrl)} alt="Sent" className="max-w-full rounded-xl mt-2 cursor-pointer hover:opacity-90 transition-opacity" onClick={() => window.open(getImageUrl(msg.mediaUrl), '_blank')} />
                      ) : msg.type === 'file' ? (
                        <a href={getImageUrl(msg.mediaUrl)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 mt-2 p-2 bg-black/5 dark:bg-white/5 rounded-xl text-inherit no-underline hover:bg-black/10 dark:hover:bg-white/10 transition-all">
                          <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center">
                            <svg className="w-4 h-4 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                          </div>
                          <div className="flex-1 overflow-hidden">
                            <p className="text-[11px] font-black truncate">{msg.mediaName || 'Fichier'}</p>
                            <p className="text-[9px] opacity-60">{(msg.mediaSize / 1024).toFixed(1)} KB</p>
                          </div>
                        </a>
                      ) : (
                        msg.content
                      )}
                      <div className={`text-[9px] mt-1 opacity-60 ${isRightSide ? 'text-right' : 'text-left'}`}>
                        {new Date(msg.createdAt).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Input */}
            <div className="p-4 md:p-6 bg-white dark:bg-slate-800 border-t border-gray-100 dark:border-slate-700 transition-colors">
              <div className="flex gap-2 md:gap-4">
                <input
                  type="text"
                  placeholder="Répondre au client..."
                  className="flex-1 px-4 md:px-6 py-3 md:py-4 bg-gray-50 dark:bg-slate-900/50 border border-gray-200 dark:border-slate-700 rounded-2xl focus:ring-4 focus:ring-blue-50 dark:focus:ring-blue-900/20 transition-all outline-none font-bold text-gray-700 dark:text-slate-200 text-sm md:text-base"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                />
                <button
                  onClick={handleSend}
                  className="bg-blue-600 text-white px-4 md:px-8 rounded-2xl font-black hover:bg-blue-700 transition-all shadow-lg shadow-blue-100 dark:shadow-none active:scale-95 text-xs md:text-sm"
                >
                  Envoyer
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-400 p-8 text-center">
            <div className="w-16 h-16 md:w-20 md:h-20 bg-white dark:bg-slate-800 rounded-[25px] md:rounded-3xl shadow-sm flex items-center justify-center mb-4 transition-colors">
              <svg className="w-8 h-8 md:w-10 md:h-10 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
            </div>
            <p className="font-black text-xs md:text-sm">Sélectionnez un ticket pour répondre</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default SupportTab;
