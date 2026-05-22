import React, { useState, useEffect } from 'react';
import Modal from '../common/Modal';
import SmartSearch from '../common/SmartSearch';
import { createFormat, updateFormatLots, updateFormat, deleteFormat } from '../../services/formatService';
import { CubeIcon, TagIcon, PencilIcon, CheckIcon, XMarkIcon, MagnifyingGlassIcon, Squares2X2Icon, RectangleStackIcon, PlusIcon, TrashIcon } from '@heroicons/react/24/outline';

const FormatLotManager = ({ isOpen, onClose, onSwitchToCategory, lots, formats, products, onAddLot, onRefresh }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFormat, setSelectedFormat] = useState(null);
  const [editingId, setEditingId] = useState(null); // Used for lot editing
  const [editingFormatId, setEditingFormatId] = useState(null); // Used for format name editing
  const [editFormatName, setEditFormatName] = useState('');
  const [tempLots, setTempLots] = useState([]);
  
  // Format creation state
  const [isAddingFormat, setIsAddingFormat] = useState(false);
  const [newFormatName, setNewFormatName] = useState('');
  
  // Lot creation state
  const [showAddLotForm, setShowAddLotForm] = useState(false);
  const [newLot, setNewLot] = useState({ nom: '', quantite_unitaire: '' });

  useEffect(() => {
    if (isOpen && formats?.length > 0 && !selectedFormat) {
      setSelectedFormat(formats[0]);
    }
  }, [isOpen, formats]);

  const handleUpdateLots = async (formatId, newLots) => {
    try {
      const result = await updateFormatLots(formatId, newLots);
      if (onRefresh) await onRefresh();
      setEditingId(null);
      // Update local selected format if needed
      if (selectedFormat?._id === formatId) {
        setSelectedFormat(prev => ({ ...prev, lots: newLots }));
      }
      alert(result.message || 'Lots mis à jour avec succès');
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
      }
    } catch (err) {
      alert('Erreur lors de la création du lot');
    }
  };

  const handleCreateFormat = async () => {
    if (!newFormatName.trim()) return;
    try {
      await createFormat({ nom: newFormatName });
      setNewFormatName('');
      setIsAddingFormat(false);
      if (onRefresh) await onRefresh();
    } catch (err) {
      alert(err.response?.data?.message || 'Erreur lors de la création du format');
    }
  };

  const handleUpdateFormat = async (id) => {
    if (!editFormatName.trim()) return;
    try {
      await updateFormat(id, { nom: editFormatName });
      setEditingFormatId(null);
      if (onRefresh) await onRefresh();
    } catch (err) {
      alert('Erreur lors de la mise à jour du format');
    }
  };

  const handleDeleteFormat = async (id) => {
    if (!window.confirm('Supprimer ce format ?')) return;
    try {
      await deleteFormat(id);
      if (selectedFormat?._id === id) setSelectedFormat(null);
      if (onRefresh) await onRefresh();
    } catch (err) {
      alert('Erreur lors de la suppression du format');
    }
  };

  const renderLotBadges = (formatLots, isEditing) => {
    const currentLots = isEditing ? tempLots : (formatLots || []);
    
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

  const filteredFormats = formats?.filter(f => 
    f.nom?.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  const impactedProductsCount = products?.filter(p => 
    (p.format?._id || p.format) === selectedFormat?._id
  ).length || 0;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Gestion des Lots par Format" size="xl">
      <div className="flex flex-col h-[80vh] sm:h-[650px] bg-white dark:bg-slate-800 rounded-xl overflow-hidden transition-colors">
        
        {/* Toggle Header */}
        <div className="px-6 py-4 border-b dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 flex justify-center items-center shrink-0 transition-colors">
           <div className="flex bg-slate-200 dark:bg-slate-800 p-1 rounded-xl border border-slate-300 dark:border-slate-700">
              <button 
                onClick={onSwitchToCategory}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all text-slate-500 dark:text-slate-400 hover:text-indigo-600"
              >
                <Squares2X2Icon className="w-4 h-4" />
                Par Catégorie
              </button>
              <button 
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all bg-white dark:bg-slate-700 text-indigo-600 shadow-sm border border-slate-200 dark:border-slate-600"
              >
                <RectangleStackIcon className="w-4 h-4" />
                Par Format
              </button>
           </div>
        </div>

        <div className="flex flex-col sm:flex-row flex-1 overflow-hidden">
          {/* Sidebar - Formats */}
          <div className="w-full sm:w-72 bg-slate-50 dark:bg-slate-900 border-b sm:border-b-0 sm:border-r border-slate-200 dark:border-slate-700 flex flex-col overflow-hidden shrink-0 transition-colors">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 shrink-0 space-y-3 transition-colors">
               <h4 className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">Formats Disponibles</h4>
               <div className="relative">
                 <input 
                   type="text"
                   value={searchTerm}
                   onChange={(e) => setSearchTerm(e.target.value)}
                   placeholder="Rechercher un format..."
                   className="w-full text-xs py-2 pl-8 pr-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-indigo-400 dark:focus:border-indigo-500 dark:text-white transition-colors"
                 />
                 <MagnifyingGlassIcon className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
               </div>

               {/* Add Format Button */}
               {isAddingFormat ? (
                 <div className="relative flex items-center animate-in slide-in-from-top-2 duration-200">
                    <input 
                      placeholder="Nom du format (ex: 1.5L)..."
                      value={newFormatName}
                      onChange={e => setNewFormatName(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && handleCreateFormat()}
                      className="w-full text-xs py-2 pl-3 pr-16 bg-white dark:bg-slate-800 border border-indigo-400 dark:border-indigo-500 rounded-xl outline-none focus:ring-4 focus:ring-indigo-50 dark:focus:ring-indigo-900/20 shadow-sm font-bold text-slate-800 dark:text-white transition-all"
                      autoFocus
                    />
                    <div className="absolute right-1.5 flex gap-1">
                      <button 
                        onClick={handleCreateFormat} 
                        className="p-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors shadow-sm"
                      >
                        <CheckIcon className="w-3 h-3 stroke-[3]" />
                      </button>
                      <button 
                        onClick={() => setIsAddingFormat(false)} 
                        className="p-1.5 bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
                      >
                        <XMarkIcon className="w-3 h-3 stroke-[3]" />
                      </button>
                    </div>
                 </div>
               ) : (
                 <button 
                   onClick={() => { setIsAddingFormat(true); setNewFormatName(''); }}
                   className="w-full flex items-center justify-center gap-2 py-2 bg-indigo-600 text-white rounded-xl text-xs font-black uppercase tracking-wider hover:bg-indigo-700 transition-all shadow-md shadow-indigo-100 dark:shadow-indigo-900/20 border border-indigo-500"
                 >
                   <PlusIcon className="w-4 h-4" />
                   <span>Ajouter un Format</span>
                 </button>
               )}
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-1 custom-scrollbar">
              {filteredFormats.map((format) => (
                <div key={format._id} className="group relative">
                  <div
                    className={`flex items-center justify-between px-4 py-3 cursor-pointer rounded-xl transition-all ${selectedFormat?._id === format._id ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-md border border-slate-200 dark:border-slate-700 font-black' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold'}`}
                    onClick={() => { setSelectedFormat(format); setEditingId(null); }}
                  >
                    <span className="truncate text-sm">{format.nom}</span>
                    
                    <div className="flex items-center gap-1.5">
                      {/* Badge Count */}
                      {!(selectedFormat?._id === format._id) && (
                        <span className="text-[9px] px-1.5 py-0.5 bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400 rounded-md">
                          {format.lots?.length || 0}
                        </span>
                      )}

                      {/* Inline Actions */}
                      <div className={`${selectedFormat?._id === format._id ? 'flex' : 'hidden group-hover:flex'} items-center gap-1 transition-opacity`}>
                        <button 
                          onClick={(e) => { e.stopPropagation(); setEditingFormatId(format._id); setEditFormatName(format.nom); }}
                          className="p-1 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400"
                        >
                          <PencilIcon className="w-3.5 h-3.5" />
                        </button>
                        <button 
                          onClick={(e) => { e.stopPropagation(); handleDeleteFormat(format._id); }}
                          className="p-1 hover:bg-red-50 dark:hover:bg-red-900/30 rounded text-slate-400 hover:text-red-600"
                        >
                          <TrashIcon className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {editingFormatId === format._id && (
                    <div className="mt-1 px-2 mb-2" onClick={e => e.stopPropagation()}>
                       <div className="relative flex items-center animate-in zoom-in-95 duration-200">
                          <input 
                            value={editFormatName} 
                            onChange={e => setEditFormatName(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && handleUpdateFormat(format._id)}
                            className="w-full text-xs py-2 pl-3 pr-16 bg-white dark:bg-slate-700 border border-indigo-400 dark:border-indigo-500 rounded-xl outline-none focus:ring-4 focus:ring-indigo-50 dark:focus:ring-indigo-900/20 shadow-sm font-bold text-slate-800 dark:text-white transition-all"
                            autoFocus
                          />
                          <div className="absolute right-1.5 flex gap-1">
                            <button 
                              onClick={() => handleUpdateFormat(format._id)} 
                              className="p-1.5 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition-colors shadow-sm"
                            >
                              <CheckIcon className="w-3 h-3 stroke-[3]" />
                            </button>
                            <button 
                              onClick={() => setEditingFormatId(null)} 
                              className="p-1.5 bg-slate-100 dark:bg-slate-600 text-slate-500 dark:text-slate-300 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-500 transition-colors"
                            >
                              <XMarkIcon className="w-3 h-3 stroke-[3]" />
                            </button>
                          </div>
                       </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Main Area */}
          <div className="flex-1 bg-white dark:bg-slate-800 flex flex-col overflow-hidden transition-colors">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800 shrink-0">
               <h4 className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">Détails du Format</h4>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 custom-scrollbar bg-slate-50/30 dark:bg-slate-900/30 transition-colors">
              {selectedFormat ? (
                <div className="space-y-6">
                  {/* Format Detail Card */}
                  <div className="bg-indigo-600 rounded-3xl p-6 shadow-lg shadow-indigo-200 text-white relative group overflow-hidden">
                     <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-110 transition-transform">
                        <RectangleStackIcon className="w-24 h-24 rotate-12" />
                     </div>
                     
                     <div className="relative z-10">
                        <div className="flex items-center justify-between mb-4">
                           <div>
                              <h3 className="text-xl font-black uppercase tracking-tight">{selectedFormat.nom}</h3>
                              <p className="text-xs text-indigo-100 font-medium opacity-80 mt-1">
                                Les lots de ce format remplacent les lots des produits (Priorité Format)
                              </p>
                           </div>
                           
                           {editingId === selectedFormat._id ? (
                              <div className="flex items-center gap-2">
                                 <button 
                                   onClick={() => handleUpdateLots(selectedFormat._id, tempLots)} 
                                   className="px-4 py-2 bg-white text-indigo-600 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-50 transition-all"
                                 >
                                   Enregistrer
                                 </button>
                                 <button 
                                   onClick={() => setEditingId(null)} 
                                   className="px-4 py-2 bg-indigo-500/50 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-500 transition-all"
                                 >
                                   Annuler
                                 </button>
                              </div>
                           ) : (
                              <button 
                                 onClick={() => { 
                                   setEditingId(selectedFormat._id); 
                                   setTempLots(selectedFormat.lots?.map(l => typeof l === 'object' ? l._id : l) || []); 
                                 }}
                                 className="px-4 py-2 bg-white/20 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-white hover:text-indigo-600 transition-all border border-white/30"
                              >
                                 Gérer les lots
                              </button>
                           )}
                        </div>

                        <div className="flex flex-wrap gap-2">
                           {(editingId === selectedFormat._id ? tempLots : (selectedFormat.lots || [])).map(lotId => {
                              const lot = (lots || []).find(l => (typeof l === 'object' ? l._id : l) === (typeof lotId === 'object' ? lotId._id : lotId));
                              return lot ? (
                                 <span key={lot._id} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/10 backdrop-blur-md border border-white/20 text-white rounded-xl text-[10px] font-bold">
                                    <CubeIcon className="w-3.5 h-3.5 text-indigo-200" />
                                    {lot.nom} {lot.quantite_unitaire && <span className="opacity-60 ml-0.5">({lot.quantite_unitaire})</span>}
                                    {editingId === selectedFormat._id && (
                                       <button onClick={() => setTempLots(prev => prev.filter(id => (typeof id === 'object' ? id._id : id) !== lot._id))} className="ml-1 hover:text-red-300">
                                          <XMarkIcon className="w-3.5 h-3.5 stroke-[3]" />
                                       </button>
                                    )}
                                 </span>
                              ) : null;
                           })}
                           {(editingId === selectedFormat._id ? tempLots : (selectedFormat.lots || [])).length === 0 && (
                             <span className="text-[10px] font-bold opacity-60 italic">Aucun lot assigné</span>
                           )}
                        </div>

                        {editingId === selectedFormat._id && (
                           <div className="mt-6 space-y-4 pt-4 border-t border-white/10">
                              <div className="flex items-center gap-3 text-amber-300 bg-amber-400/10 p-3 rounded-xl border border-amber-400/20">
                                <XMarkIcon className="w-5 h-5 shrink-0" />
                                <p className="text-[10px] font-bold leading-tight">
                                  Attention: En enregistrant, les lots de <strong>{impactedProductsCount} produits</strong> seront remplacés par cette nouvelle liste.
                                </p>
                              </div>
                              
                              {showAddLotForm ? (
                                 <div className="bg-white/10 p-4 rounded-2xl border border-white/20">
                                    <div className="grid grid-cols-2 gap-3 mb-3">
                                       <input value={newLot.nom} onChange={e => setNewLot({...newLot, nom: e.target.value})} placeholder="Nom du pack" className="w-full text-xs p-2.5 bg-white/10 border border-white/20 rounded-xl outline-none placeholder:text-white/50 text-white" />
                                       <input type="number" value={newLot.quantite_unitaire} onChange={e => setNewLot({...newLot, quantite_unitaire: e.target.value})} placeholder="Unités" min="1" className="w-full text-xs p-2.5 bg-white/10 border border-white/20 rounded-xl outline-none text-white" />
                                    </div>
                                    <div className="flex gap-2">
                                       <button onClick={handleCreateLot} className="flex-1 py-2 bg-white text-indigo-600 rounded-xl text-[9px] font-black uppercase">Créer</button>
                                       <button onClick={() => setShowAddLotForm(false)} className="px-4 py-2 bg-indigo-500/50 text-white rounded-xl text-[9px] font-black uppercase">Annuler</button>
                                    </div>
                                 </div>
                              ) : (
                                 <div className="flex gap-2">
                                    <div className="flex-1">
                                       <SmartSearch
                                          value=""
                                          onChange={(val) => { if (val && !tempLots.includes(val)) setTempLots([...tempLots, val]); }}
                                          options={(lots || []).filter(l => !tempLots.includes(typeof l === 'object' ? l._id : l))}
                                          placeholder="Associer un lot au format..."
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

                  {/* Info Box */}
                  <div className="p-4 bg-slate-100 dark:bg-slate-700/50 rounded-2xl border border-slate-200 dark:border-slate-700">
                    <h5 className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Règle de Priorité</h5>
                    <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                      Lorsqu'un format possède des lots (comme configuré ci-dessus), ces lots deviennent les <strong>seuls lots autorisés</strong> pour les produits de ce format. Les lots hérités de la catégorie sont ignorés.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center py-20 px-4">
                  <div className="w-20 h-20 bg-white dark:bg-slate-800 rounded-full shadow-sm flex items-center justify-center mb-6 border border-slate-100 dark:border-slate-700">
                     <RectangleStackIcon className="w-10 h-10 text-slate-200 dark:text-slate-700" />
                  </div>
                  <h3 className="text-lg font-black text-slate-800 dark:text-slate-200 mb-2">Sélectionnez un format</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xs font-medium italic">Choisissez un format dans la liste de gauche pour configurer ses lots de livraison.</p>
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

export default FormatLotManager;
