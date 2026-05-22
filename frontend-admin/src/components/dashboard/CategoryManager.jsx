import React, { useState, useEffect } from 'react';
import Modal from '../common/Modal';

import { getCategoryTree, updateCategorie, deleteCategorie, createCategorie } from '../../services/categorieService';
import { PencilIcon, TrashIcon, PlusIcon, ArrowsRightLeftIcon, FolderIcon, CheckIcon, XMarkIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';


const CategoryManager = ({ isOpen, onClose, onRefresh, lots, selectedProductCount, onBulkMove, isSelectionMode, setIsSelectionMode }) => {
  const [mobileShowSidebar, setMobileShowSidebar] = useState(true);
  const [tree, setTree] = useState([]);
  const [activeL1Id, setActiveL1Id] = useState(null);
  const activeL1 = tree.find(c => c._id === activeL1Id);
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editLots, setEditLots] = useState([]);
  const [addingToId, setAddingToId] = useState(null);
  const [newName, setNewName] = useState('');
  const [searchTermRayon, setSearchTermRayon] = useState('');

  const fetchTree = React.useCallback(async () => {
    try {
      const data = await getCategoryTree();
      setTree(data);
      if (data.length > 0 && !activeL1Id) {
        setActiveL1Id(data[0]._id);
      }
    } catch (err) {
      console.error('Erreur lors du chargement de l\'arborescence:', err);
    }
  }, [activeL1Id]);

  useEffect(() => {
    if (isOpen) fetchTree();
  }, [isOpen, fetchTree]);

  const handleCreate = async (parentId = null) => {
    if (!newName.trim()) return;
    try {
      await createCategorie({ nom: newName, parent: parentId });
      setNewName('');
      setAddingToId(null);
      await fetchTree();
      if (onRefresh) onRefresh();
    } catch (err) {
      alert(err.response?.data?.message || 'Erreur lors de la création');
    }
  };

  const handleUpdate = async (id) => {
    try {
      await updateCategorie(id, { nom: editName, lots: editLots });
      setEditingId(null);
      setEditLots([]);
      await fetchTree();
      if (onRefresh) onRefresh();
    } catch (err) {
      alert('Erreur lors de la mise à jour');
    }
  };

  const handleDelete = async (id, hasSub) => {
    if (hasSub) return alert('Supprimez d\'abord les sous-catégories');
    if (!window.confirm('Supprimer cette catégorie ?')) return;
    try {
      await deleteCategorie(id);
      await fetchTree();
      if (onRefresh) onRefresh();
    } catch (err) {
      alert('Erreur lors de la suppression');
    }
  };

  const renderEditForm = (cat) => (
    <div className="relative flex items-center animate-in fade-in zoom-in-95 duration-200 w-full max-w-[280px]">
      <input 
        value={editName} 
        onChange={e => setEditName(e.target.value)}
        onKeyDown={e => e.key === 'Enter' && handleUpdate(cat._id)}
        className="w-full text-sm sm:text-xs py-2 pl-3 pr-16 bg-white dark:bg-slate-700 border border-indigo-400 dark:border-indigo-500 rounded-xl outline-none focus:ring-4 focus:ring-indigo-50 dark:focus:ring-indigo-900/20 shadow-sm font-bold text-slate-800 dark:text-white transition-all"
        autoFocus
        placeholder="Nom"
      />
      <div className="absolute right-1.5 flex gap-1">
        <button 
          onClick={() => handleUpdate(cat._id)} 
          className="p-1.5 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition-colors shadow-sm"
          title="Enregistrer"
        >
          <CheckIcon className="w-3 h-3 stroke-[3]" />
        </button>
        <button 
          onClick={() => setEditingId(null)} 
          className="p-1.5 bg-slate-100 dark:bg-slate-600 text-slate-500 dark:text-slate-300 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-500 transition-colors"
          title="Annuler"
        >
          <XMarkIcon className="w-3 h-3 stroke-[3]" />
        </button>
      </div>
    </div>
  );

  const renderAddForm = (parentId) => (
    <div className="relative flex items-center animate-in slide-in-from-top-2 duration-200 w-full max-w-[280px]">
      <input 
        placeholder="Nouveau..."
        value={newName}
        onChange={e => setNewName(e.target.value)}
        onKeyDown={e => e.key === 'Enter' && handleCreate(parentId)}
        className="w-full text-sm sm:text-xs py-2 pl-3 pr-16 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-xl outline-none focus:ring-4 focus:ring-indigo-50 dark:focus:ring-indigo-900/20 shadow-sm font-medium text-slate-900 dark:text-white transition-all"
        autoFocus
      />
      <div className="absolute right-1.5 flex gap-1">
        <button 
          onClick={() => handleCreate(parentId)} 
          className="p-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors shadow-sm"
          title="Ajouter"
        >
          <PlusIcon className="w-3 h-3 stroke-[3]" />
        </button>
        <button 
          onClick={() => setAddingToId(null)} 
          className="p-1.5 bg-slate-100 dark:bg-slate-600 text-slate-500 dark:text-slate-300 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-500 transition-colors"
          title="Annuler"
        >
          <XMarkIcon className="w-3 h-3 stroke-[3]" />
        </button>
      </div>
    </div>
  );

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Gestion de l'Arborescence" size="xl">
      <div className="flex flex-col h-[85vh] sm:h-[600px] bg-white dark:bg-slate-800 rounded-xl overflow-hidden transition-colors">
        <div className="flex flex-col sm:flex-row flex-1 overflow-hidden">
          {/* Sidebar - L1 (Rayons) */}
          <div className="w-full sm:w-72 bg-slate-50 dark:bg-slate-900 border-b sm:border-b-0 sm:border-r border-slate-200 dark:border-slate-700 flex flex-col overflow-hidden shrink-0 transition-colors">
            <div className="px-4 sm:px-5 py-3 sm:py-4 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 shrink-0 space-y-3 transition-colors">
               <div className="flex items-center justify-between">
                 <h4 className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">Rayons principaux</h4>
                 <button 
                   className="sm:hidden text-[9px] font-bold text-indigo-600 uppercase"
                   onClick={() => setMobileShowSidebar(!mobileShowSidebar)}
                 >
                   {mobileShowSidebar ? 'Masquer' : 'Afficher'}
                 </button>
               </div>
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

               {/* Add Rayon Button - Mobile and Desktop below search */}
               {addingToId === 'root' ? (
                 <div className="animate-in slide-in-from-top-1 duration-200">{renderAddForm(null)}</div>
               ) : (
                 <button 
                   onClick={() => { setAddingToId('root'); setNewName(''); }}
                   className="w-full flex items-center justify-center gap-2 py-2 bg-indigo-600 text-white rounded-xl text-xs font-black uppercase tracking-wider hover:bg-indigo-700 transition-all shadow-md shadow-indigo-100 dark:shadow-indigo-900/20 border border-indigo-500"
                 >
                   <PlusIcon className="w-4 h-4" />
                   <span>Ajouter un Rayon</span>
                 </button>
               )}
            </div>
            <div className={`${mobileShowSidebar ? 'flex' : 'hidden'} sm:flex flex-row sm:flex-col flex-1 overflow-x-auto sm:overflow-x-hidden overflow-y-hidden sm:overflow-y-auto p-2 gap-3 sm:gap-0 sm:space-y-1 custom-scrollbar`}>
              {tree.filter(cat => cat.nom?.toLowerCase().includes(searchTermRayon.toLowerCase())).map((cat) => (
                /* On mobile: horizontal pills. On desktop: vertical list */
                <div key={cat._id} className="group relative">
                  <div
                    className={`flex items-center justify-between px-3 sm:px-4 py-2 sm:py-3 cursor-pointer rounded-xl transition-all whitespace-nowrap sm:whitespace-normal ${activeL1Id === cat._id ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm border border-slate-200 dark:border-slate-700 font-bold' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium'}`}
                    onClick={() => setActiveL1Id(cat._id)}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="truncate text-xs sm:text-sm">{cat.nom}</span>
                    </div>
                    
                    {/* Bouton Placer pour L1 si c'est un dernier enfant */}
                    {isSelectionMode && selectedProductCount > 0 && (!cat.subcategories || cat.subcategories.length === 0) && (
                      <button 
                        onClick={(e) => { e.stopPropagation(); onBulkMove(cat._id); }}
                        className="ml-2 px-2 py-1 bg-indigo-600 text-white rounded-lg text-[9px] font-black uppercase tracking-tighter hover:bg-indigo-700 transition-all animate-in zoom-in"
                      >
                        Placer ici
                      </button>
                    )}

                    {/* Inline Actions for L1 */}
                    <div className={`${activeL1Id === cat._id ? 'flex' : 'hidden sm:flex'} items-center gap-1 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity`}>
                      <button 
                        onClick={(e) => { e.stopPropagation(); setEditingId(cat._id); setEditName(cat.nom); setEditLots(cat.lots?.map(l => typeof l === 'object' ? l._id : l) || []); }}
                        className="p-1 hover:bg-indigo-50 rounded text-slate-400 hover:text-indigo-600"
                      >
                        <PencilIcon className="w-3.5 h-3.5" />
                      </button>
                      <button 
                        onClick={(e) => { e.stopPropagation(); handleDelete(cat._id, cat.subcategories?.length > 0); }}
                        className="p-1 hover:bg-red-50 rounded text-slate-400 hover:text-red-600"
                      >
                        <TrashIcon className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  
                  {editingId === cat._id && (
                    <div className="mt-1 px-2" onClick={e => e.stopPropagation()}>
                       {renderEditForm(cat)}
                    </div>
                  )}
                </div>
              ))}
              
              {/* Removed redundant button from here as it is now in the header */}

              {/* Nouveau bouton de sélection */}
              {!isSelectionMode && (
                <div className="hidden sm:block mt-8 px-2 pt-8 border-t border-slate-200 dark:border-slate-700 transition-colors">
                  <div className="bg-indigo-50 dark:bg-indigo-900/20 rounded-2xl p-4 border border-indigo-100 dark:border-indigo-800/50 transition-colors">
                    <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider mb-3 leading-tight">
                      Déplacer produit vers un autre catégorie
                    </p>
                    <button
                      onClick={() => {
                        setIsSelectionMode(true);
                        onClose();
                      }}
                      className="w-full flex items-center justify-center gap-2 py-2.5 bg-indigo-600 text-white rounded-xl text-xs font-black hover:bg-indigo-700 transition-all shadow-md shadow-indigo-200"
                    >
                      <FolderIcon className="w-4 h-4" />
                      Sélectionner
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Main Area - L2 & L3 (Divisions & Segments) */}
          <div className="flex-1 bg-white dark:bg-slate-900 flex flex-col overflow-hidden transition-colors">
            <div className="flex-1 flex flex-col min-w-0 bg-white dark:bg-slate-900 h-full overflow-y-auto custom-scrollbar border-t sm:border-t-0 border-slate-100 dark:border-slate-800 p-4 pt-6 sm:p-6 transition-colors">
            {activeL1 ? (
              <div className="space-y-10">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4 transition-colors">
                  <div>
                    <h2 className="text-base sm:text-xl font-black text-slate-900 dark:text-white truncate">{activeL1.nom}</h2>
                    <p className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 font-medium mt-1">Gérer les divisions et segments de ce rayon</p>
                  </div>
                  <button 
                    onClick={() => { setAddingToId(activeL1._id); setNewName(''); }}
                    className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-slate-900 text-white rounded-lg text-xs font-bold hover:bg-slate-800 transition-all shrink-0"
                  >
                    <PlusIcon className="w-4 h-4 hidden sm:block" />
                    <span className="sm:hidden">+ Division</span>
                    <span className="hidden sm:inline">Nouvelle Division</span>
                  </button>
                </div>

                {addingToId === activeL1._id && (
                  <div className="mb-6 max-w-md">{renderAddForm(activeL1._id)}</div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-8">
                  {activeL1.subcategories?.map((l2) => (
                    <div key={l2._id} className="group flex flex-col h-full bg-slate-50/50 dark:bg-slate-800/30 rounded-2xl border border-slate-100 dark:border-slate-700/50 p-5 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:shadow-sm transition-all">
                      <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-200 dark:border-slate-700 transition-colors">
                        {editingId === l2._id ? (
                           <div className="flex-1">{renderEditForm(l2)}</div>
                        ) : (
                          <>
                            <div className="flex flex-col gap-1">
                              <span className="font-black text-sm text-slate-800 dark:text-slate-200 uppercase tracking-tight">{l2.nom}</span>
                            </div>
                            <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                              <button 
                                onClick={() => { setEditingId(l2._id); setEditName(l2.nom); setEditLots(l2.lots?.map(l => typeof l === 'object' ? l._id : l) || []); }}
                                className="p-1.5 hover:bg-indigo-100 rounded-lg text-slate-400 hover:text-indigo-600"
                              >
                                <PencilIcon className="w-4 h-4" />
                              </button>
                               <button 
                                onClick={() => handleDelete(l2._id, l2.subcategories?.length > 0)}
                                className="p-1.5 hover:bg-red-100 rounded-lg text-slate-400 hover:text-red-600"
                              >
                                <TrashIcon className="w-4 h-4" />
                              </button>

                              {isSelectionMode && selectedProductCount > 0 && (!l2.subcategories || l2.subcategories.length === 0) && (
                                <button 
                                  onClick={() => onBulkMove(l2._id)}
                                  className="ml-2 px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-[10px] font-black uppercase tracking-tighter hover:bg-indigo-700 transition-all flex items-center gap-1 shadow-sm animate-in zoom-in"
                                  title={`Placer les ${selectedProductCount} produits ici`}
                                >
                                  <ArrowsRightLeftIcon className="w-3 h-3" />
                                  Placer ici
                                </button>
                              )}
                            </div>
                          </>
                        )}
                      </div>

                      <ul className="flex-1 space-y-2">
                        {l2.subcategories?.map((l3) => (
                          <li key={l3._id} className="group/item flex items-center justify-between py-1.5 px-2 hover:bg-white dark:hover:bg-slate-700 rounded-lg transition-all border border-transparent hover:border-slate-200 dark:hover:border-slate-600">
                            {editingId === l3._id ? (
                              <div className="flex-1">{renderEditForm(l3)}</div>
                            ) : (
                              <>
                                <div className="flex items-center gap-2">
                                  <div className="w-1.5 h-1.5 rounded-full bg-slate-300 dark:bg-slate-600 group-hover/item:bg-indigo-400 transition-colors"></div>
                                  <span className="text-xs font-bold text-slate-600 dark:text-slate-400 group-hover/item:text-slate-900 dark:group-hover/item:text-white">{l3.nom}</span>
                                </div>
                                <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover/item:opacity-100 transition-opacity">
                                  <button 
                                    onClick={() => { setEditingId(l3._id); setEditName(l3.nom); setEditLots(l3.lots?.map(l => typeof l === 'object' ? l._id : l) || []); }}
                                    className="p-1 hover:bg-indigo-50 rounded text-slate-400 hover:text-indigo-600"
                                  >
                                    <PencilIcon className="w-3 h-3" />
                                  </button>
                                  <button 
                                    onClick={() => handleDelete(l3._id, false)}
                                    className="p-1 hover:bg-red-50 rounded text-slate-400 hover:text-red-600"
                                  >
                                    <TrashIcon className="w-3 h-3" />
                                  </button>

                                  {isSelectionMode && selectedProductCount > 0 && (
                                    <button 
                                      onClick={() => onBulkMove(l3._id)}
                                      className="ml-2 px-2 py-1 bg-emerald-600 text-white rounded-md text-[9px] font-black uppercase tracking-tighter hover:bg-emerald-700 transition-all flex items-center gap-1 shadow-sm animate-in zoom-in"
                                      title={`Placer les ${selectedProductCount} produits ici`}
                                    >
                                      <ArrowsRightLeftIcon className="w-2.5 h-2.5" />
                                      Placer
                                    </button>
                                  )}
                                </div>
                              </>
                            )}
                          </li>
                        ))}
                      </ul>

                      {/* Add L3 Button */}
                      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700 transition-colors">
                        {addingToId === l2._id ? (
                          renderAddForm(l2._id)
                        ) : (
                          <button 
                            onClick={() => { setAddingToId(l2._id); setNewName(''); }}
                            className="flex items-center gap-1.5 text-[10px] font-black text-slate-400 dark:text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors uppercase tracking-widest"
                          >
                            <PlusIcon className="w-3.5 h-3.5" />
                            Ajouter un Segment
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                  
                  {/* Empty state for L2 */}
                  {(!activeL1.subcategories || activeL1.subcategories.length === 0) && (
                    <div className="col-span-full py-12 text-center bg-slate-50 dark:bg-slate-900/50 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-3xl transition-colors">
                       <FolderIcon className="w-12 h-12 text-slate-200 dark:text-slate-800 mx-auto mb-3" />
                       <p className="text-slate-400 dark:text-slate-500 font-bold text-sm">Aucune division dans ce rayon</p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 sm:p-12">
                <div className="w-16 sm:w-20 h-16 sm:h-20 bg-slate-50 dark:bg-slate-800/50 rounded-full flex items-center justify-center mb-4 sm:mb-6 transition-colors">
                   <FolderIcon className="w-8 sm:w-10 h-8 sm:h-10 text-slate-200 dark:text-slate-700" />
                </div>
                <h3 className="text-base sm:text-lg font-black text-slate-800 dark:text-slate-200 mb-2 transition-colors">Sélectionnez un rayon</h3>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-xs font-medium transition-colors">Choisissez un rayon ci-dessus pour gérer ses divisions et segments.</p>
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

export default CategoryManager;
