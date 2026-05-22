import { useState, useMemo } from 'react';
import SearchBar from '../common/SearchBar';
import FilterModal from '../common/FilterModal';
import SmartSearch from '../common/SmartSearch';
import { formatIdBadge } from '../../utils/idFormatter';
import CodeBadge from '../common/CodeBadge';
import { getVoyageCode, getFormattedVoyageCode } from '../../utils/codeUtils';

const VoyagesTable = ({ voyages, onEdit, onDelete, onViewDetails, onViewTracking, chauffeurs, camions }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [sortOrder, setSortOrder] = useState('desc'); // 'desc' = plus récent en premier, 'asc' = plus ancien en premier
  
  // États temporaires pour le modal
  const [tempFilterStatus, setTempFilterStatus] = useState('all');
  const [tempFilterChauffeur, setTempFilterChauffeur] = useState('');
  const [tempFilterCamion, setTempFilterCamion] = useState('');
  const [tempFilterDateDebut, setTempFilterDateDebut] = useState('');
  const [tempFilterDateFin, setTempFilterDateFin] = useState('');
  
  // États appliqués
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterChauffeur, setFilterChauffeur] = useState('');
  const [filterCamion, setFilterCamion] = useState('');
  const [filterDateDebut, setFilterDateDebut] = useState('');
  const [filterDateFin, setFilterDateFin] = useState('');
  const [page, setPage] = useState(1);
  const [isTableView, setIsTableView] = useState(() => {
    const saved = localStorage.getItem('voyages_view_mode');
    return saved !== null ? JSON.parse(saved) : true;
  });

  const handleSetView = (view) => {
    setIsTableView(view);
    localStorage.setItem('voyages_view_mode', JSON.stringify(view));
  };
  const itemsPerPage = 20;

  const hasActiveFilters = filterStatus !== 'all' || filterChauffeur || 
                          filterCamion || filterDateDebut || filterDateFin;

  const handleOpenFilter = () => {
    // Copier les filtres actuels dans les états temporaires
    setTempFilterStatus(filterStatus);
    setTempFilterChauffeur(filterChauffeur);
    setTempFilterCamion(filterCamion);
    setTempFilterDateDebut(filterDateDebut);
    setTempFilterDateFin(filterDateFin);
    setShowFilterModal(true);
  };

  const handleApplyFilters = () => {
    setFilterStatus(tempFilterStatus);
    setFilterChauffeur(tempFilterChauffeur);
    setFilterCamion(tempFilterCamion);
    setFilterDateDebut(tempFilterDateDebut);
    setFilterDateFin(tempFilterDateFin);
    setPage(1); // Reset to page 1
    setShowFilterModal(false);
  };

  const handleResetFilters = () => {
    setTempFilterStatus('all');
    setTempFilterChauffeur('');
    setTempFilterCamion('');
    setTempFilterDateDebut('');
    setTempFilterDateFin('');
  };

  const handleClearAllFilters = () => {
    setSearchTerm('');
    setFilterStatus('all');
    setFilterChauffeur('');
    setFilterCamion('');
    setFilterDateDebut('');
    setFilterDateFin('');
    setPage(1); // Reset to page 1
  };

  const filteredVoyages = useMemo(() => {
    console.log('🔍 Tri des voyages avec sortOrder:', sortOrder);
    const filtered = voyages.filter(voyage => {
      const voyageCode = getVoyageCode(voyage);
      const formattedCode = getFormattedVoyageCode(voyage);
      const matchesSearch = 
        voyage._id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        voyageCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        formattedCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        voyage.chauffeur?.utilisateur?.username?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        voyage.camion?.immatriculation?.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesStatus = filterStatus === 'all' || voyage.statut === filterStatus;
      const matchesChauffeur = !filterChauffeur || voyage.chauffeur?._id === filterChauffeur;
      const matchesCamion = !filterCamion || voyage.camion?._id === filterCamion;
      
      // Filtre par date
      let matchesDate = true;
      if (filterDateDebut || filterDateFin) {
        if (voyage.date_depart) {
          const voyageDate = new Date(voyage.date_depart);
          
          if (filterDateDebut) {
            const filterDateDebut_obj = new Date(filterDateDebut);
            filterDateDebut_obj.setHours(0, 0, 0, 0); // Début de journée
            if (voyageDate < filterDateDebut_obj) {
              matchesDate = false;
            }
          }
          
          if (filterDateFin) {
            const filterDateFin_obj = new Date(filterDateFin);
            filterDateFin_obj.setHours(23, 59, 59, 999); // Fin de journée
            if (voyageDate > filterDateFin_obj) {
              matchesDate = false;
            }
          }
        } else {
          // Si le voyage n'a pas de date_depart, l'exclure du filtrage par date
          matchesDate = false;
        }
      }
      
      return matchesSearch && matchesStatus && matchesChauffeur && matchesCamion && matchesDate;
    });
    
    const sorted = [...filtered].sort((a, b) => {
      const numA = a.numero_voyage || 0;
      const numB = b.numero_voyage || 0;
      return sortOrder === 'desc' ? numB - numA : numA - numB;
    });

    
    console.log('✅ Voyages triés (premiers 3):', sorted.slice(0, 3).map(v => ({
      id: v._id?.substring(0, 8),
      createdAt: v.createdAt,
      date_depart: v.date_depart
    })));
    
    return sorted;
  }, [voyages, searchTerm, filterStatus, filterChauffeur, filterCamion, filterDateDebut, filterDateFin, sortOrder]);

  // Pagination logic
  const totalPages = Math.ceil(filteredVoyages.length / itemsPerPage);
  const paginatedVoyages = useMemo(() => {
    const start = (page - 1) * itemsPerPage;
    return filteredVoyages.slice(start, start + itemsPerPage);
  }, [filteredVoyages, page]);

  const getStatusConfig = (statut) => {
    const configs = {
      'EN_ATTENTE': { label: 'En attente', color: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400 border border-yellow-200 dark:border-yellow-800/50', icon: '⏱' },
      'PLANIFIE': { label: 'Planifié', color: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 border border-purple-200 dark:border-purple-800/50', icon: '📅' },
      'EN_COURS': { label: 'En cours', color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800/50', icon: '🚚' },
      'TERMINE': { label: 'Terminé', color: 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-800/50', icon: '✓' },
      'ANNULE': { label: 'Annulé', color: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800/50', icon: '✕' }
    };
    return configs[statut] || configs['EN_ATTENTE'];
  };

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm dark:shadow-soft-dark border border-gray-200 dark:border-slate-700 transition-colors">
      <div className="p-6 border-b border-gray-200 dark:border-slate-700 transition-colors">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <SearchBar
              value={searchTerm}
              onChange={(val) => { setSearchTerm(val); setPage(1); }}
              placeholder="Rechercher par ID, chauffeur ou camion..."
            />
          </div>
          <button
            onClick={() => {
              console.log('🔄 Changement de tri:', sortOrder, '->', sortOrder === 'desc' ? 'asc' : 'desc');
              setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc');
              setPage(1);
            }}
            className="flex items-center gap-2 px-4 py-2 text-sm font-bold bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-600 rounded-lg transition-all border border-transparent dark:border-slate-600"
            title={sortOrder === 'desc' ? 'Trier du plus ancien au plus récent' : 'Trier du plus récent au plus ancien'}
          >
            <svg className={`w-5 h-5 transition-transform duration-300 ${sortOrder === 'desc' ? '' : 'rotate-180'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12" />
            </svg>
            {sortOrder === 'desc' ? 'Plus récent' : 'Plus ancien'}
          </button>
          <button
            onClick={handleOpenFilter}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-lg transition-all border ${
              hasActiveFilters
                ? 'bg-blue-600 text-white border-blue-500 shadow-sm shadow-blue-500/20'
                : 'bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-600 border-transparent dark:border-slate-600'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
            </svg>
            Filtres
            {hasActiveFilters && (
              <span className="ml-1 px-2 py-0.5 text-xs bg-white text-blue-600 rounded-full font-semibold">
                {[filterStatus !== 'all', filterChauffeur, filterCamion, filterDateDebut, filterDateFin].filter(Boolean).length}
              </span>
            )}
          </button>
          {(hasActiveFilters || searchTerm) && (
            <button
              onClick={handleClearAllFilters}
              className="px-4 py-2 text-sm font-bold text-gray-600 dark:text-slate-400 bg-gray-100 dark:bg-slate-700/50 hover:bg-gray-200 dark:hover:bg-slate-600 rounded-lg transition-all border border-transparent dark:border-slate-600"
            >
              Réinitialiser
            </button>
          )}

          {/* View Toggle - Hidden on Mobile */}
          <div className="hidden md:flex bg-gray-100 dark:bg-slate-700 rounded-lg p-1 border border-transparent dark:border-slate-600 ml-2">
            <button
              onClick={() => handleSetView(false)}
              className={`p-1.5 rounded-md transition-all ${!isTableView ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`}
              title="Vue Cartes"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
              </svg>
            </button>
            <button
              onClick={() => handleSetView(true)}
              className={`p-1.5 rounded-md transition-all ${isTableView ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`}
              title="Vue Tableau"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Modal de filtrage */}
      <FilterModal
        isOpen={showFilterModal}
        onClose={() => setShowFilterModal(false)}
        onApply={handleApplyFilters}
        onReset={handleResetFilters}
        title="Filtrer les voyages"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">Statut</label>
            <select
              value={tempFilterStatus}
              onChange={(e) => setTempFilterStatus(e.target.value)}
               className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 transition-colors"
            >
              <option value="all">Tous les statuts</option>
              <option value="EN_ATTENTE">En attente</option>
              <option value="EN_COURS">En cours</option>
              <option value="TERMINE">Terminé</option>
              <option value="ANNULE">Annulé</option>
            </select>
          </div>

          <div>
            <SmartSearch
              label="Chauffeur"
              value={tempFilterChauffeur}
              onChange={(value) => setTempFilterChauffeur(value || '')}
              options={chauffeurs?.filter(c => !c.isVirtual).map(chauffeur => ({
                ...chauffeur,
                nom: chauffeur.utilisateur?.username || 'N/A'
              })) || []}
              placeholder="Rechercher un chauffeur..."
              allowCreate={false}
            />
          </div>

          <div>
            <SmartSearch
              label="Camion"
              value={tempFilterCamion}
              onChange={(value) => setTempFilterCamion(value || '')}
              options={camions?.map(camion => ({
                ...camion,
                nom: `${camion.immatriculation} - ${camion.capacite} kg (${camion.statut})`
              })) || []}
              placeholder="Rechercher un camion..."
              allowCreate={false}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">Date début</label>
              <input
                type="date"
                value={tempFilterDateDebut}
                onChange={(e) => setTempFilterDateDebut(e.target.value)}
                max={tempFilterDateFin || undefined}
                className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 transition-colors"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">Date fin</label>
              <input
                type="date"
                value={tempFilterDateFin}
                onChange={(e) => setTempFilterDateFin(e.target.value)}
                min={tempFilterDateDebut || undefined}
                className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 transition-colors"
              />
            </div>
          </div>
        </div>
      </FilterModal>
      {/* Unified View for Mobile and Desktop */}
      <div className="block md:hidden">
        {/* Mobile Card List View (Always on mobile, optional on desktop if !isTableView) */}
        <div className="p-4 space-y-4">
        {paginatedVoyages.length > 0 ? paginatedVoyages.map((voyage) => {
          const statusConfig = getStatusConfig(voyage.statut);

          return (
            <div key={`mobile-${voyage._id}`} className="dashboard-card p-5 space-y-4">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <CodeBadge item={voyage} type="VOY" size="sm" />
                  <div className="flex items-center mt-2">
                    <div className="h-8 w-8 bg-brand-50 dark:bg-brand-900 rounded-full flex items-center justify-center mr-2 border border-brand-100 dark:border-brand-800">
                      <span className="text-brand-600 dark:text-brand-400 font-bold text-xs">
                        {voyage.chauffeur?.utilisateur?.username?.charAt(0).toUpperCase() || '?'}
                      </span>
                    </div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white truncate max-w-[150px]">
                      {voyage.chauffeur?.utilisateur?.username || 'Non assigné'}
                    </div>
                  </div>
                </div>
                <span className={`px-3 py-1 inline-flex items-center text-[10px] leading-5 font-bold rounded-full border shadow-sm ${statusConfig.color}`}>
                   <span className="mr-1">{statusConfig.icon}</span>
                   {statusConfig.label}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 py-3 border-y border-slate-100 dark:border-slate-700/50">
                 <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Livraisons</p>
                    <p className="text-sm font-black text-slate-900 dark:text-white">
                      {voyage.livraisons?.length || 0} arrêt(s)
                    </p>
                 </div>
                 <div className="text-right">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Date Départ</p>
                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                      {voyage.date_depart ? new Date(voyage.date_depart).toLocaleDateString('fr-FR') : 'Non définie'}
                    </p>
                 </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  onClick={() => onViewDetails(voyage)}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-50 dark:bg-slate-700/50 text-slate-700 dark:text-slate-200 rounded-xl font-bold text-xs border border-slate-200 dark:border-slate-700 transition-all active:scale-95"
                >
                  Détails
                </button>
                
                {voyage.statut === 'EN_ATTENTE' ? (
                  <>
                    <button
                      onClick={() => onEdit(voyage)}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-brand-600 text-white rounded-xl font-bold text-xs shadow-sm shadow-brand-500/20 transition-all active:scale-95"
                    >
                      Modifier
                    </button>
                    <button
                      onClick={() => onDelete(voyage._id)}
                      className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 rounded-xl font-bold text-xs border border-rose-200 dark:border-rose-900/50 transition-all active:scale-95"
                    >
                      Supprimer
                    </button>
                  </>
                ) : (
                  <button
                    disabled
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 rounded-xl font-bold text-xs transition-all opacity-50 cursor-not-allowed"
                  >
                    Verrouillé
                  </button>
                )}
              </div>
            </div>
          );
        }) : (
          <div className="dashboard-card p-12 text-center">
            <span className="text-4xl mb-4 block">🛣️</span>
            <p className="text-slate-500 font-bold uppercase tracking-widest text-xs">Aucun voyage</p>
          </div>
        )}
        </div>
      </div>

      {/* Desktop View (Conditional Cards or Table) */}
      <div className={`hidden md:block ${!isTableView ? 'p-6 grid grid-cols-1 xl:grid-cols-2 gap-6' : ''}`}>
        {!isTableView ? (
          /* Cards on Desktop (2 columns) */
          paginatedVoyages.map((voyage) => {
            const statusConfig = getStatusConfig(voyage.statut);

            return (
              <div key={`desktop-card-${voyage._id}`} className="dashboard-card p-6 space-y-4 hover:shadow-xl transition-all duration-300 border-l-4 border-l-brand-500">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <CodeBadge item={voyage} type="VOY" size="sm" />
                      <span className="text-xs text-slate-400 font-medium">| {voyage.date_depart ? new Date(voyage.date_depart).toLocaleDateString('fr-FR') : 'Date non définie'}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 bg-brand-50 dark:bg-brand-900 rounded-full flex items-center justify-center border border-brand-100 dark:border-brand-800">
                        <span className="text-brand-600 dark:text-brand-400 font-bold">
                          {voyage.chauffeur?.utilisateur?.username?.charAt(0).toUpperCase() || '?'}
                        </span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-sm font-bold text-slate-900 dark:text-white">
                          {voyage.chauffeur?.utilisateur?.username || 'Non assigné'}
                        </span>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium uppercase tracking-wider">Chauffeur</span>
                      </div>
                    </div>
                  </div>
                  <span className={`px-4 py-1.5 inline-flex items-center text-xs leading-5 font-black rounded-full border shadow-sm ${statusConfig.color}`}>
                    <span className="mr-2">{statusConfig.icon}</span>
                    <span className="uppercase tracking-widest">{statusConfig.label}</span>
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-6 py-4 border-y border-slate-100 dark:border-slate-700/50">
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Camion</p>
                    <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                      {voyage.camion?.immatriculation || 'N/A'}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Livraisons</p>
                    <p className="text-lg font-black text-slate-900 dark:text-white">
                      {voyage.livraisons?.length || 0} arrêt(s)
                    </p>
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => onViewDetails(voyage)}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-50 dark:bg-slate-700/50 text-slate-700 dark:text-slate-200 rounded-xl font-bold text-xs border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 transition-all active:scale-95"
                  >
                    Détails
                  </button>
                  
                  {voyage.statut === 'EN_ATTENTE' && (
                    <>
                      <button
                        onClick={() => onEdit(voyage)}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-brand-600 text-white rounded-xl font-bold text-xs shadow-lg shadow-brand-500/20 hover:bg-brand-700 transition-all active:scale-95"
                      >
                        Modifier
                      </button>
                      <button
                        onClick={() => onDelete(voyage._id)}
                        className="px-4 flex items-center justify-center gap-2 py-2.5 bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 rounded-xl font-bold text-xs border border-rose-200 dark:border-rose-900/50 hover:bg-rose-100 dark:hover:bg-rose-900/40 transition-all active:scale-95"
                        title="Supprimer le voyage"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })
        ) : (
          /* Table View on Desktop */
          <div className="border border-gray-200 dark:border-slate-700 rounded-xl overflow-hidden transition-colors shadow-sm">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-700 transition-colors">
          <thead className="bg-gray-50 dark:bg-slate-900/50 transition-colors">
            <tr className="divide-x divide-gray-200 dark:divide-slate-700">
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 dark:text-slate-400 capitalize transition-colors">
                Voyage
              </th>
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 dark:text-slate-400 capitalize transition-colors">
                Chauffeur
              </th>
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 dark:text-slate-400 capitalize transition-colors">
                Livraisons
              </th>
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 dark:text-slate-400 capitalize transition-colors">
                Statut
              </th>
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 dark:text-slate-400 capitalize transition-colors">
                Date Départ
              </th>
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 dark:text-slate-400 capitalize transition-colors">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-slate-800 divide-y divide-gray-200 dark:divide-slate-700 transition-colors">
            {paginatedVoyages.length > 0 ? paginatedVoyages.map((voyage) => {
              const statusConfig = getStatusConfig(voyage.statut);
              
              return (
                <tr key={voyage._id} className="hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors duration-150 group divide-x divide-gray-200 dark:divide-slate-700">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div>
                        <CodeBadge item={voyage} type="VOY" size="xs" />
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="h-8 w-8 bg-brand-50 dark:bg-brand-900 rounded-full flex items-center justify-center mr-3 border border-brand-100 dark:border-brand-800">
                        <span className="text-brand-600 dark:text-brand-400 font-bold text-xs">
                          {voyage.chauffeur?.utilisateur?.username?.charAt(0).toUpperCase() || '?'}
                        </span>
                      </div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white truncate max-w-[150px]" title={voyage.chauffeur?.utilisateur?.username || 'Non assigné'}>
                        {voyage.chauffeur?.utilisateur?.username || 'Non assigné'}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                      {voyage.livraisons?.length || 0} livraison(s)
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-3 py-1 inline-flex items-center text-[10px] font-bold rounded-full border shadow-sm ${statusConfig.color}`}>
                      <span className="mr-1">{statusConfig.icon}</span>
                      <span className="uppercase tracking-widest">{statusConfig.label}</span>
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600 dark:text-slate-400 font-medium">
                    {voyage.date_depart ? new Date(voyage.date_depart).toLocaleDateString('fr-FR') : 'Non définie'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex justify-start gap-1">
                      <button
                        onClick={() => onViewDetails(voyage)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 text-gray-700 dark:text-slate-200 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-700 hover:border-gray-400 dark:hover:border-slate-500 transition-all duration-200 text-xs font-bold shadow-sm whitespace-nowrap"
                        title="Détails"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                        Détails
                      </button>
 
                      {voyage.statut === 'EN_ATTENTE' && (
                        <>
                          <button
                            onClick={() => onEdit(voyage)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-800 border border-amber-300 dark:border-amber-800 text-amber-700 dark:text-amber-400 rounded-lg hover:bg-amber-50 dark:hover:bg-amber-900/20 transition-all duration-200 text-xs font-bold shadow-sm whitespace-nowrap"
                            title="Modifier"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                            Modifier
                          </button>
                          <button
                            onClick={() => onDelete(voyage._id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-800 border border-red-300 dark:border-red-800 text-red-700 dark:text-red-400 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-all duration-200 text-xs font-bold shadow-sm whitespace-nowrap"
                            title="Annuler"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                            Annuler
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            }) : (
              <tr>
                <td colSpan="6" className="px-6 py-12 text-center text-gray-500 dark:text-slate-400 bg-white dark:bg-slate-800 transition-colors">
                  {searchTerm || filterStatus !== 'all' ? 'Aucun résultat trouvé' : 'Aucun voyage disponible'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    )}
    </div>

      {/* Pagination UI */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-900/30 transition-colors">
          <p className="text-sm text-gray-500 dark:text-slate-400 trasition-colors">
            <span className="font-semibold text-gray-700 dark:text-slate-200 transition-colors">{filteredVoyages.length}</span> voyage(s) au total
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="px-3 py-1.5 text-sm bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 rounded-lg disabled:opacity-40 text-slate-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-600 transition-colors shadow-sm"
            >
              ← Préc.
            </button>
            <span className="text-sm font-medium text-gray-700 dark:text-slate-200 px-2 transition-colors">
              {page} / {totalPages}
            </span>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="px-3 py-1.5 text-sm bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 rounded-lg disabled:opacity-40 text-slate-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-600 transition-colors shadow-sm"
            >
              Suiv. →
            </button>
          </div>
        </div>
      )}

      {filteredVoyages.length > 0 && totalPages <= 1 && (
        <div className="px-6 py-4 bg-gray-50 dark:bg-slate-900/30 border-t border-gray-200 dark:border-slate-700 transition-colors">
          <p className="text-sm text-gray-600 dark:text-slate-400 transition-colors">
            Affichage de {filteredVoyages.length} voyage{filteredVoyages.length > 1 ? 's' : ''} sur {voyages.length}
          </p>
        </div>
      )}
    </div>
  );
};

export default VoyagesTable;
