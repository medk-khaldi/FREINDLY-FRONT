import React, { useState, useMemo } from 'react';
import { ChartBarIcon, MapPinIcon, UserIcon, InformationCircleIcon, FunnelIcon, ChevronDownIcon, ArrowUpRightIcon } from '@heroicons/react/24/outline';
import SearchBar from '../common/SearchBar';

const PDVListTable = ({ pdvs, onViewStats }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterClassification, setFilterClassification] = useState('all');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [page, setPage] = useState(1);
  const itemsPerPage = 10;

  const filteredPdvs = useMemo(() => {
    return pdvs.filter(pdv => {
      const matchesSearch = !searchTerm || 
        pdv.nom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        pdv.adresse?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        pdv.responsable_nom?.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesClassification = filterClassification === 'all' || pdv.classification === filterClassification;
      
      return matchesSearch && matchesClassification;
    });
  }, [pdvs, searchTerm, filterClassification]);

  const totalPages = Math.ceil(filteredPdvs.length / itemsPerPage);
  const paginatedPdvs = filteredPdvs.slice((page - 1) * itemsPerPage, page * itemsPerPage);

  const getRankBadge = (classification) => {
    const rank = classification || 'N/A';
    let color = 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-700 dark:text-slate-400 dark:border-slate-600';
    
    if (rank === 'VIP' || rank === 'GOLD') {
      color = 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800';
    } else if (rank === 'SILVER') {
      color = 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800';
    } else if (rank === 'BRONZE') {
      color = 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-900/30 dark:text-orange-400 dark:border-orange-800';
    }

    return (
      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border uppercase tracking-wider ${color}`}>
        {rank}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-white dark:bg-slate-800 p-4 rounded-3xl shadow-soft border border-slate-100 dark:border-slate-700/50 transition-all">
        <div className="max-w-md w-full">
          <SearchBar 
            value={searchTerm} 
            onChange={setSearchTerm} 
            placeholder="Rechercher (Nom, Adresse, Responsable)..." 
          />
        </div>
        
        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          {/* Custom Rank Dropdown */}
          <div className="relative flex-1 lg:flex-none">
            <button 
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className="w-full lg:w-auto pl-11 pr-10 py-3 bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-2xl text-[10px] font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 hover:border-emerald-500/50 transition-all outline-none flex items-center justify-between shadow-soft group"
            >
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <FunnelIcon className="w-4 h-4 text-emerald-500 group-hover:scale-110 transition-transform" />
              </div>
              <span className="truncate">
                {filterClassification === 'all' ? 'Tous les Ranks' : `Rank ${filterClassification}`}
              </span>
              <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-slate-400">
                <ChevronDownIcon className={`w-4 h-4 transition-transform duration-300 ${isDropdownOpen ? 'rotate-180' : ''}`} />
              </div>
            </button>

            {isDropdownOpen && (
              <>
                <div 
                  className="fixed inset-0 z-10" 
                  onClick={() => setIsDropdownOpen(false)}
                ></div>
                <div className="absolute top-full mt-2 left-0 right-0 lg:w-64 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-[1.5rem] shadow-premium z-20 py-2 animate-in fade-in zoom-in duration-200 origin-top">
                  {[
                    { id: 'all', label: 'Tous les Ranks', color: 'bg-slate-400' },
                    { id: 'GOLD', label: 'Rank GOLD / VIP', color: 'bg-amber-500' },
                    { id: 'SILVER', label: 'Rank SILVER', color: 'bg-blue-500' },
                    { id: 'BRONZE', label: 'Rank BRONZE', color: 'bg-orange-500' },
                    { id: 'NOUVEAU', label: 'Rank NOUVEAU', color: 'bg-emerald-500' }
                  ].map((option) => (
                    <button
                      key={option.id}
                      onClick={() => {
                        setFilterClassification(option.id);
                        setIsDropdownOpen(false);
                        setPage(1);
                      }}
                      className={`w-full px-5 py-3.5 text-left flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors ${filterClassification === option.id ? 'bg-emerald-50/50 dark:bg-emerald-900/10' : ''}`}
                    >
                      <span className={`w-2 h-2 rounded-full ${option.color} ${filterClassification === option.id ? 'ring-4 ring-emerald-500/20' : ''}`}></span>
                      <span className={`text-[10px] font-black uppercase tracking-widest ${filterClassification === option.id ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-600 dark:text-slate-400'}`}>
                        {option.label}
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="hidden sm:flex px-5 py-3 rounded-2xl bg-emerald-500 dark:bg-emerald-600 text-[10px] font-black text-white uppercase tracking-[0.2em] items-center gap-2 shadow-lg shadow-emerald-500/20">
            <div className="w-1.5 h-1.5 bg-white rounded-full animate-pulse"></div>
            {filteredPdvs.length} PDVs
          </div>
        </div>
      </div>

      {/* Vue Table (Desktop) */}
      <div className="hidden md:block bg-white dark:bg-slate-800 rounded-[2.5rem] shadow-premium border border-slate-100 dark:border-slate-700/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-700 text-left">
            <thead className="bg-slate-50/50 dark:bg-slate-900/50 uppercase tracking-[0.2em] text-[10px] font-black text-slate-400 dark:text-slate-500">
              <tr>
                <th className="px-8 py-5">Point de Vente</th>
                <th className="px-6 py-5">Classification</th>
                <th className="px-6 py-5">Contact</th>
                <th className="px-6 py-5">Responsable</th>
                <th className="px-8 py-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
              {paginatedPdvs.map((pdv) => (
                <tr key={pdv._id} className="hover:bg-slate-50/80 dark:hover:bg-slate-700/30 transition-colors group border-b border-slate-50 dark:border-slate-700/50 last:border-0">
                  <td className="px-8 py-5">
                    <div className="flex items-center">
                      <div className="h-12 w-12 bg-white dark:bg-slate-700 rounded-2xl flex items-center justify-center text-emerald-600 dark:text-emerald-400 border border-slate-100 dark:border-slate-600 mr-4 shadow-sm group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                        <MapPinIcon className="w-6 h-6" />
                      </div>
                      <div>
                        <div className="text-sm font-black text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">{pdv.nom}</div>
                        <div className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-tight line-clamp-1">{pdv.adresse || 'Aucune adresse'}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <div className="flex flex-col gap-1.5 items-start">
                      {getRankBadge(pdv.classification)}
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <div className="space-y-1">
                       <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest block">Email / Tel</span>
                       <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block truncate max-w-[200px]">{pdv.email || 'Pas d\'email'}</span>
                       <span className="text-[11px] font-black text-emerald-600 dark:text-emerald-400">{pdv.telephone || 'Sans tel'}</span>
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <div className="flex items-center text-xs font-bold text-slate-600 dark:text-slate-400">
                      <div className="h-7 w-7 rounded-lg bg-slate-100 dark:bg-slate-700 flex items-center justify-center mr-2">
                        <UserIcon className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                      </div>
                      {pdv.responsable_nom || 'NC'}
                    </div>
                  </td>
                  <td className="px-8 py-5 text-right">
                    <div className="flex items-center justify-end">
                      <button 
                        onClick={() => onViewStats(pdv)}
                        className="flex items-center gap-3 px-5 py-2.5 bg-slate-900 dark:bg-emerald-600 text-white hover:bg-slate-800 dark:hover:bg-emerald-500 rounded-2xl transition-all font-black text-[10px] uppercase tracking-[0.15em] shadow-lg shadow-slate-200 dark:shadow-none border border-transparent active:scale-95 group/btn"
                        title="Voir Statistiques"
                      >
                        <ChartBarIcon className="w-4 h-4 group-hover/btn:scale-110 transition-transform" />
                        Analyses
                        <ArrowUpRightIcon className="w-3 h-3 opacity-50" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Vue Cartes (Mobile) */}
      <div className="md:hidden space-y-4">
        {paginatedPdvs.map((pdv) => (
          <div key={pdv._id} className="bg-white dark:bg-slate-800 rounded-[2rem] border border-slate-100 dark:border-slate-700 shadow-premium overflow-hidden group">
            <div className="p-6 space-y-5">
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-4">
                  <div className="h-14 w-14 bg-emerald-50 dark:bg-emerald-900/30 rounded-[1.25rem] flex items-center justify-center text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-800 shadow-inner">
                    <MapPinIcon className="w-7 h-7" />
                  </div>
                  <div>
                    <h3 className="font-black text-slate-900 dark:text-white text-lg leading-tight group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">{pdv.nom}</h3>
                    <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-1">PDV Client</p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  {getRankBadge(pdv.classification)}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3">
                <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-700">
                  <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1.5">Contact & Responsable</p>
                  <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{pdv.email || 'Pas d\'email'}</p>
                  <p className="text-xs font-black text-emerald-600 dark:text-emerald-400 mt-1">{pdv.telephone || 'Pas de tel'}</p>
                  <div className="flex items-center gap-2 mt-2 pt-2 border-t border-slate-100 dark:border-slate-700">
                    <UserIcon className="w-3 h-3 text-slate-400" />
                    <span className="text-[11px] font-bold text-slate-600 dark:text-slate-400">{pdv.responsable_nom || 'NC'}</span>
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <button 
                  onClick={() => onViewStats(pdv)}
                  className="w-full flex items-center justify-center gap-3 py-4 bg-slate-900 dark:bg-emerald-600 text-white rounded-[1.5rem] font-black text-[10px] uppercase tracking-[0.2em] shadow-xl shadow-slate-200 dark:shadow-none active:scale-[0.98] transition-all group/btn"
                >
                  <ChartBarIcon className="w-5 h-5 group-hover/btn:scale-110 transition-transform" />
                  Analyses Détaillées
                  <ArrowUpRightIcon className="w-4 h-4 opacity-50" />
                </button>
              </div>
            </div>
            
            {/* Adresse footer */}
            <div className="px-6 py-3 bg-slate-50 dark:bg-slate-900/80 border-t border-slate-100 dark:border-slate-700/50 flex items-center gap-2">
              <InformationCircleIcon className="w-3 h-3 text-slate-400 dark:text-slate-500" />
              <p className="text-[10px] font-medium text-slate-400 dark:text-slate-500 truncate">{pdv.adresse || 'Aucune adresse enregistrée'}</p>
            </div>
          </div>
        ))}
      </div>

      {paginatedPdvs.length === 0 && (
        <div className="bg-white dark:bg-slate-800 rounded-[3rem] py-24 text-center border-2 border-dashed border-slate-100 dark:border-slate-700">
          <div className="flex flex-col items-center gap-4">
            <div className="h-20 w-20 bg-slate-50 dark:bg-slate-900 rounded-full flex items-center justify-center text-slate-200 dark:text-slate-700">
              <MapPinIcon className="w-10 h-10" />
            </div>
            <div className="space-y-1">
              <p className="font-black text-slate-900 dark:text-white text-xl tracking-tight">Aucun point de vente trouvé</p>
              <p className="text-slate-400 dark:text-slate-500 font-bold text-sm">Essayez de modifier vos filtres ou votre recherche</p>
            </div>
          </div>
        </div>
      )}
      
      {/* Pagination UI */}
      {totalPages > 1 && (
        <div className="bg-white dark:bg-slate-800 px-8 py-5 rounded-[2rem] border border-slate-100 dark:border-slate-700 shadow-soft flex flex-col sm:flex-row items-center justify-between gap-4">
          <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
            Page {page} <span className="text-slate-200 dark:text-slate-700 mx-2">/</span> {totalPages} <span className="text-emerald-600 dark:text-emerald-400 ml-4">({filteredPdvs.length} résultats)</span>
          </span>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button 
              onClick={() => {
                setPage(p => Math.max(1, p - 1));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              disabled={page === 1}
              className="flex-1 sm:flex-none px-6 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl text-[10px] font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 disabled:opacity-30 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all shadow-sm active:scale-95"
            >
              Précédent
            </button>
            <button 
              onClick={() => {
                setPage(p => Math.min(totalPages, p + 1));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              disabled={page === totalPages}
              className="flex-1 sm:flex-none px-6 py-2.5 bg-slate-900 dark:bg-emerald-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-800 dark:hover:bg-emerald-700 disabled:opacity-30 transition-all shadow-lg shadow-slate-200 dark:shadow-none active:scale-95"
            >
              Suivant
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default PDVListTable;
