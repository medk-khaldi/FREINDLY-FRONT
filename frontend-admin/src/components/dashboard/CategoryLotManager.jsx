import React, { useState, useEffect } from 'react';
import Modal from '../common/Modal';
import SmartSearch from '../common/SmartSearch';
import { getCategoryTree, updateCategorie } from '../../services/categorieService';
import { FolderIcon, CubeIcon, TagIcon, PencilIcon, CheckIcon, XMarkIcon, MagnifyingGlassIcon, Squares2X2Icon, RectangleStackIcon } from '@heroicons/react/24/outline';

const CategoryLotManager = ({ isOpen, onClose, onRefresh, lots, onAddLot, onSwitchToFormat }) => {
  const [tree, setTree] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeL1, setActiveL1] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [tempLots, setTempLots] = useState([]);
  
  // Lot creation state
  const [showAddLotForm, setShowAddLotForm] = useState(false);
  const [newLot, setNewLot] = useState({ nom: '', quantite_unitaire: '' });
  const [searchTermRayon, setSearchTermRayon] = useState('');

  const fetchTree = async () => {
    setLoading(true);
    try {
      const data = await getCategoryTree();
      setTree(data);
      if (data.length > 0) {
        if (!activeL1) {
          setActiveL1(data[0]);
        } else {
          const updatedActive = data.find(c => c._id === activeL1._id);
          if (updatedActive) setActiveL1(updatedActive);
        }
      }
    } catch (err) {
      console.error('Erreur lors du chargement de l\'arborescence:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) fetchTree();
  }, [isOpen]);

  const handleUpdateLots = async (catId, newLots) => {
    try {
      await updateCategorie(catId, { lots: newLots });
      await fetchTree();
      if (onRefresh) onRefresh();
      setEditingId(null);
    } catch (err) {
      alert('Erreur lors de la mise à jour des lots');
    }
  };

  const handleCreateLot = async () => {
    if (!newLot.nom.trim()) return;
    try {
      const created = await onAddLot(newLot);
      if (created && created._id) {
        if (editingId) {
          setTempLots(prev => [...prev, created._id]);
        }
        setShowAddLotForm(false);
        setNewLot({ nom: '', quantite_unitaire: '' });
      } else {
        // Si la création a échoué (ex: doublon), on cherche si le lot existe déjà localement
        const existing = (lots || []).find(l => l.nom.toLowerCase() === newLot.nom.trim().toLowerCase());
        if (existing) {
          if (editingId && !tempLots.includes(existing._id)) {
            setTempLots(prev => [...prev, existing._id]);
          }
          setShowAddLotForm(false);
          setNewLot({ nom: '', quantite_unitaire: '' });
        }
      }
    } catch (err) {
      alert('Erreur lors de la création du lot');
    }
  };

  const renderLotBadges = (catLots, catId, isEditing) => {
    const currentLots = isEditing ? tempLots : (catLots || []);
    
    return (
      <div className="flex flex-wrap gap-1.5 mt-2">
        {currentLots.map(lotId => {
          const lot = (lots || []).find(l => (typeof l === 'object' ? l._id : l) === (typeof lotId === 'object' ? lotId._id : lotId));
          return lot ? (
            <span key={lot._id} className="inline-flex items-center gap-1.5 px-2 py-1 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 rounded-lg text-[10px] font-bold shadow-sm transition-colors">
              <CubeIcon className="w-3 h-3 text-slate-400 dark:text-slate-500" />
              {lot.nom} {lot.quantite_unitaire && <span className="opacity-60 ml-0.5">({lot.quantite_unitaire})</span>}
              {isEditing && (
                <button 
                  onClick={() => setTempLots(prev => prev.filter(id => (typeof id === 'object' ? id._id : id) !== lot._id))}
                  className="hover:text-red-500 transition-colors"
                >
                  <XMarkIcon className="w-3 h-3 stroke-[3]" />
                </button>
              )}
            </span>
          ) : null;
        })}
      </div>
    );
  };

  const renderAddLotForm = (isCompact = false) => (
    <div className={`bg-white dark:bg-slate-800 border-2 border-indigo-100 dark:border-indigo-900/50 rounded-3xl animate-in zoom-in-95 duration-200 shadow-xl shadow-indigo-100/50 dark:shadow-none overflow-hidden transition-colors ${isCompact ? 'p-4' : 'p-5'}`}>
      <div className="bg-indigo-50/50 dark:bg-indigo-900/20 -mx-5 -mt-5 px-5 py-3 border-b border-indigo-100 dark:border-indigo-900/50 mb-4 flex items-center gap-2 transition-colors">
        <div className="w-6 h-6 bg-indigo-600 rounded-lg flex items-center justify-center">
          <TagIcon className="w-3.5 h-3.5 text-white" />
        </div>
        <span className="text-[10px] font-black text-indigo-700 uppercase tracking-widest">Nouveau Lot de Livraison</span>
      </div>
      
      <div className={`grid ${isCompact ? 'grid-cols-1' : 'grid-cols-2'} gap-4 mb-5`}>
        <div className="space-y-1.5">
          <label className="text-[9px] font-black text-slate-400 uppercase tracking-wider block ml-1">Nom du pack</label>
          <div className="relative">
            <input 
              value={newLot.nom}
              onChange={e => setNewLot({...newLot, nom: e.target.value})}
              placeholder="Ex: Pack de 6"
              className="w-full text-xs font-bold p-3 bg-slate-50 dark:bg-slate-700 border-2 border-slate-100 dark:border-slate-600 rounded-2xl outline-none focus:border-indigo-400 dark:focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-700 dark:text-white transition-all shadow-sm"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <label className="text-[9px] font-black text-slate-400 uppercase tracking-wider block ml-1">Quantité (Unités)</label>
          <div className="relative">
            <input 
              type="number"
              value={newLot.quantite_unitaire}
              onChange={e => setNewLot({...newLot, quantite_unitaire: e.target.value})}
              placeholder="1"
              min="1"
              className="w-full text-xs font-bold p-3 bg-slate-50 dark:bg-slate-700 border-2 border-slate-100 dark:border-slate-600 rounded-2xl outline-none focus:border-indigo-400 dark:focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-700 dark:text-white transition-all shadow-sm"
            />
          </div>
        </div>
      </div>
      
      <div className="flex gap-3">
        <button 
          onClick={handleCreateLot}
          className="flex-2 grow py-3 bg-indigo-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all active:scale-95"
        >
          Créer et Ajouter
        </button>
        <button 
          onClick={() => setShowAddLotForm(false)}
          className="flex-1 py-3 bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-200 dark:hover:bg-slate-600 transition-all"
        >
          Annuler
        </button>
      </div>
    </div>
  );

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Gestion des Lots par Catégorie" size="xl">
      <div className="flex flex-col h-[80vh] sm:h-[650px] bg-white dark:bg-slate-800 rounded-xl overflow-hidden transition-colors">
        {/* Header */}
        <div className="px-6 py-4 border-b dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 flex justify-center items-center shrink-0 transition-colors">
           <div className="flex bg-slate-200 dark:bg-slate-800 p-1 rounded-xl border border-slate-300 dark:border-slate-700">
              <button 
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all bg-white dark:bg-slate-700 text-indigo-600 shadow-sm border border-slate-200 dark:border-slate-600"
              >
                <Squares2X2Icon className="w-4 h-4" />
                Par Catégorie
              </button>
              <button 
                onClick={onSwitchToFormat}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all text-slate-500 dark:text-slate-400 hover:text-indigo-600"
              >
                <RectangleStackIcon className="w-4 h-4" />
                Par Format
              </button>
           </div>
        </div>

        <div className="flex flex-col sm:flex-row flex-1 overflow-hidden">
          {/* Sidebar - L1 (Rayons) */}
          <div className="w-full sm:w-72 bg-slate-50 dark:bg-slate-900 border-b sm:border-b-0 sm:border-r border-slate-200 dark:border-slate-700 flex flex-col overflow-hidden shrink-0 transition-colors">
            <div className="px-4 sm:px-5 py-3 sm:py-4 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 shrink-0 space-y-3 transition-colors">
               <h4 className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">Rayons principaux</h4>
               <div className="relative">
                 <input 
                   type="text"
                   value={searchTermRayon}
                   onChange={(e) => setSearchTermRayon(e.target.value)}
                   placeholder="Rechercher..."
                   className="w-full text-[10px] sm:text-xs py-2 pl-8 pr-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-indigo-400 dark:focus:border-indigo-500 dark:text-white transition-colors"
                 />
                 <MagnifyingGlassIcon className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
               </div>
            </div>
            <div className="flex flex-row sm:flex-col flex-1 overflow-x-auto sm:overflow-x-hidden overflow-y-hidden sm:overflow-y-auto p-2 gap-1 sm:gap-0 sm:space-y-1 custom-scrollbar">
              {tree.filter(cat => cat.nom?.toLowerCase().includes(searchTermRayon.toLowerCase())).map((cat) => (
                <div
                  key={cat._id}
                  className={`flex items-center justify-between px-3 sm:px-4 py-2.5 sm:py-3.5 cursor-pointer rounded-xl transition-all whitespace-nowrap sm:whitespace-normal ${activeL1?._id === cat._id ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-md border border-slate-200 dark:border-slate-700 font-black' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold'}`}
                  onClick={() => { setActiveL1(cat); setEditingId(null); }}
                >
                  <span className="truncate text-xs sm:text-sm">{cat.nom}</span>
                  <div className="hidden sm:flex items-center gap-1">
                     <span className="text-[9px] px-1.5 py-0.5 bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400 rounded-md transition-colors">
                        {cat.subcategories?.length || 0}
                     </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Main Area */}
          <div className="flex-1 bg-white dark:bg-slate-800 flex flex-col overflow-hidden transition-colors">
            <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800 shrink-0 transition-colors">
               <h4 className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest transition-colors">Détails du Rayon : {activeL1?.nom}</h4>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 custom-scrollbar bg-slate-50/30 dark:bg-slate-900/30 transition-colors">
              {activeL1 ? (
                <div className="space-y-6">
                  {/* L1 Lot Section */}
                  <div className="bg-indigo-600 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-lg shadow-indigo-200 text-white relative group">
                     {/* Background icon with overflow hidden wrapper */}
                     <div className="absolute inset-0 overflow-hidden rounded-3xl pointer-events-none">
                        <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-110 transition-transform">
                           <TagIcon className="w-24 h-24 rotate-12" />
                        </div>
                     </div>
                     <div className="relative z-10">
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
                           <div>
                              <h3 className="text-base sm:text-xl font-black uppercase tracking-tight">{activeL1.nom}</h3>
                              <p className="text-[10px] sm:text-xs text-indigo-100 font-medium opacity-80 mt-1">Lots principaux appliqués à tout le rayon</p>
                           </div>
                           {editingId === activeL1._id ? (
                               <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                                 <button onClick={() => handleUpdateLots(activeL1._id, tempLots)} className="px-3 sm:px-4 py-2 bg-white text-indigo-600 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-50 transition-all">Enregistrer</button>
                                 <button onClick={() => setEditingId(null)} className="px-3 sm:px-4 py-2 bg-indigo-500/50 dark:bg-indigo-900/50 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-500 transition-all">Annuler</button>
                              </div>
                           ) : (
                              <button 
                                 onClick={() => { setEditingId(activeL1._id); setTempLots(activeL1.lots?.map(l => typeof l === 'object' ? l._id : l) || []); }}
                                 className="px-4 py-2 bg-white/20 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-white hover:text-indigo-600 transition-all border border-white/30"
                              >
                                 Gérer les lots du rayon
                              </button>
                           )}
                        </div>

                        <div className="flex flex-wrap gap-2">
                           {(editingId === activeL1._id ? tempLots : (activeL1.lots || [])).map(lotId => {
                              const lot = (lots || []).find(l => (typeof l === 'object' ? l._id : l) === (typeof lotId === 'object' ? lotId._id : lotId));
                              return lot ? (
                                 <span key={lot._id} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/10 backdrop-blur-md border border-white/20 text-white rounded-xl text-[10px] font-bold">
                                    <CubeIcon className="w-3.5 h-3.5 text-indigo-200" />
                                    {lot.nom} {lot.quantite_unitaire && <span className="opacity-60 ml-0.5">({lot.quantite_unitaire})</span>}
                                    {editingId === activeL1._id && (
                                       <button onClick={() => setTempLots(prev => prev.filter(id => (typeof id === 'object' ? id._id : id) !== lot._id))} className="ml-1 hover:text-red-300">
                                          <XMarkIcon className="w-3.5 h-3.5 stroke-[3]" />
                                       </button>
                                    )}
                                 </span>
                              ) : null;
                           })}
                        </div>

                        {editingId === activeL1._id && (
                           <div className="mt-4 space-y-3">
                              {showAddLotForm ? (
                                 <div className="bg-white/10 p-4 rounded-2xl border border-white/20">
                                    <div className="grid grid-cols-2 gap-3 mb-3">
                                       <input value={newLot.nom} onChange={e => setNewLot({...newLot, nom: e.target.value})} placeholder="Nom du pack" className="w-full text-xs p-2.5 bg-white/10 dark:bg-slate-800/40 border border-white/20 rounded-xl outline-none placeholder:text-white/50 text-white" />
                                       <input type="number" value={newLot.quantite_unitaire} onChange={e => setNewLot({...newLot, quantite_unitaire: e.target.value})} placeholder="1" min="1" className="w-full text-xs p-2.5 bg-white/10 dark:bg-slate-800/40 border border-white/20 rounded-xl outline-none text-white" />
                                    </div>
                                    <div className="flex gap-2">
                                       <button onClick={handleCreateLot} className="flex-1 py-2 bg-white text-indigo-600 rounded-xl text-[9px] font-black uppercase">Créer et Ajouter</button>
                                       <button onClick={() => setShowAddLotForm(false)} className="px-4 py-2 bg-indigo-500/50 dark:bg-indigo-900/50 text-white rounded-xl text-[9px] font-black uppercase">Annuler</button>
                                    </div>
                                 </div>
                              ) : (
                                 <div className="flex gap-2">
                                    <div className="flex-1 text-slate-900 dark:text-white">
                                       <SmartSearch
                                          value=""
                                          onChange={(val) => { if (val && !tempLots.includes(val)) setTempLots([...tempLots, val]); }}
                                          options={(lots || []).filter(l => !tempLots.includes(typeof l === 'object' ? l._id : l))}
                                          placeholder="Associer un lot au rayon..."
                                          size="sm"
                                       />
                                    </div>
                                    <button onClick={() => setShowAddLotForm(true)} className="px-4 bg-white/20 border border-white/30 text-white rounded-xl hover:bg-white hover:text-indigo-600 transition-all font-black">+</button>
                                 </div>
                              )}
                           </div>
                        )}
                     </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:gap-6">
                    {activeL1.subcategories?.map((l2) => (
                      <div key={l2._id} className="flex flex-col bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md transition-all">
                        {/* L2 Header */}
                        <div className="px-4 sm:px-5 py-3 sm:py-4 border-b border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 transition-colors">
                          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                            <span className="font-black text-xs sm:text-sm text-slate-800 dark:text-slate-200 uppercase tracking-tight transition-colors">{l2.nom}</span>
                            {editingId === l2._id ? (
                              <div className="flex items-center gap-2">
                                 <button onClick={() => handleUpdateLots(l2._id, tempLots)} className="p-1.5 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-800/50 transition-colors">
                                    <CheckIcon className="w-4 h-4 stroke-[3]" />
                                 </button>
                                 <button onClick={() => setEditingId(null)} className="p-1.5 bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors">
                                    <XMarkIcon className="w-4 h-4 stroke-[3]" />
                                 </button>
                              </div>
                            ) : (
                               <button 
                                 onClick={() => { setEditingId(l2._id); setTempLots(l2.lots?.map(l => typeof l === 'object' ? l._id : l) || []); }}
                                 className="p-1.5 hover:bg-indigo-50 dark:hover:bg-slate-700 text-slate-400 dark:text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-lg transition-colors"
                                 title="Modifier les lots"
                               >
                                <PencilIcon className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                          {/* L2 Lots right under name */}
                          {renderLotBadges(l2.lots, l2._id, editingId === l2._id)}
                        </div>

                        {/* L2 Content */}
                        <div className="p-3 sm:p-5 flex-1">
                          
                          {editingId === l2._id && (
                            <div className="mb-6 space-y-3">
                              <label className="text-[9px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest block transition-colors">Ajouter un lot à la division</label>
                              {showAddLotForm ? renderAddLotForm(false) : (
                                <div className="flex gap-2">
                                  <div className="flex-1">
                                    <SmartSearch
                                      value=""
                                      onChange={(val) => { if (val && !tempLots.includes(val)) setTempLots([...tempLots, val]); }}
                                      options={(lots || []).filter(l => !tempLots.includes(typeof l === 'object' ? l._id : l))}
                                      placeholder="Sélectionner un lot..."
                                      size="sm"
                                    />
                                  </div>
                                  <button 
                                    onClick={() => setShowAddLotForm(true)}
                                    className="px-4 bg-white dark:bg-slate-800 border-2 border-indigo-100 dark:border-indigo-900/50 text-indigo-600 dark:text-indigo-400 rounded-2xl hover:bg-indigo-600 dark:hover:bg-indigo-600 hover:text-white transition-all font-black text-xl flex items-center justify-center shadow-sm"
                                    title="Créer un nouveau lot"
                                  >
                                    +
                                  </button>
                                </div>
                              )}
                            </div>
                          )}

                          {/* L3 List */}
                          <div className="space-y-4">
                            <label className="text-[8px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] block transition-colors">Segments du Rayon</label>
                            <div className="space-y-3">
                              {l2.subcategories?.map((l3) => (
                                <div key={l3._id} className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-2xl border border-slate-100 dark:border-slate-700 transition-colors group">
                                  <div className="flex items-center justify-between">
                                    <div className="flex-1">
                                      <div className="flex items-center gap-2 mb-1">
                                        <div className="w-1.5 h-1.5 rounded-full bg-slate-300 dark:bg-slate-600 transition-colors"></div>
                                        <span className="text-xs font-black text-slate-700 dark:text-slate-300 transition-colors">{l3.nom}</span>
                                      </div>
                                      {/* L3 Lots right under name */}
                                      {renderLotBadges(l3.lots, l3._id, editingId === l3._id)}
                                    </div>
                                    {editingId === l3._id ? (
                                      <div className="flex items-center gap-2">
                                        <button onClick={() => handleUpdateLots(l3._id, tempLots)} className="text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 font-bold text-[10px] uppercase transition-colors">Enregistrer</button>
                                        <button onClick={() => setEditingId(null)} className="text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-400 font-bold text-[10px] uppercase transition-colors">Annuler</button>
                                      </div>
                                    ) : (
                                      <button 
                                        onClick={() => { setEditingId(l3._id); setTempLots(l3.lots?.map(l => typeof l === 'object' ? l._id : l) || []); }}
                                        className="opacity-0 group-hover:opacity-100 transition-opacity text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 font-bold text-[10px] uppercase"
                                      >
                                        Modifier
                                      </button>
                                    )}
                                  </div>
                                  
                                  {editingId === l3._id && (
                                    <div className="mt-3 space-y-3">
                                      {showAddLotForm ? renderAddLotForm(true) : (
                                        <div className="flex gap-2">
                                          <div className="flex-1">
                                            <SmartSearch
                                              value=""
                                              onChange={(val) => { if (val && !tempLots.includes(val)) setTempLots([...tempLots, val]); }}
                                              options={(lots || []).filter(l => !tempLots.includes(typeof l === 'object' ? l._id : l))}
                                              placeholder="Lier un lot..."
                                              size="sm"
                                            />
                                          </div>
                                          <button 
                                            onClick={() => setShowAddLotForm(true)}
                                            className="px-4 bg-white dark:bg-slate-800 border-2 border-indigo-100 dark:border-indigo-900/50 text-indigo-600 dark:text-indigo-400 rounded-2xl hover:bg-indigo-600 dark:hover:bg-indigo-600 hover:text-white transition-all font-black text-xl flex items-center justify-center shadow-sm"
                                            title="Créer un nouveau lot"
                                          >
                                            +
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center py-10 sm:py-20 px-4">
                  <div className="w-16 sm:w-20 h-16 sm:h-20 bg-white dark:bg-slate-800 rounded-full shadow-sm flex items-center justify-center mb-4 sm:mb-6 border border-slate-100 dark:border-slate-700 transition-colors">
                     <FolderIcon className="w-8 sm:w-10 h-8 sm:h-10 text-slate-200 dark:text-slate-700" />
                  </div>
                  <h3 className="text-base sm:text-lg font-black text-slate-800 dark:text-slate-200 mb-2 transition-colors">Prêt à configurer</h3>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-xs font-medium italic transition-colors">Sélectionnez un rayon pour commencer l'assignation des lots.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .custom-scrollbar::-webkit-scrollbar { width: 5px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #cbd5e1; }
      `}} />
    </Modal>
  );
};

export default CategoryLotManager;
