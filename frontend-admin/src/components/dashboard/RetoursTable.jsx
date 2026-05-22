import React, { useState, useEffect, useMemo, memo } from 'react';
import SearchBar from '../common/SearchBar';
import FilterModal from '../common/FilterModal';
import CodeBadge from '../common/CodeBadge';
import { formatDateTimeSplit } from '../../utils/dateUtils';
import { getAllRetours } from '../../services/retourService';

const RetoursTable = ({ onViewDetails, onRemettreEnStock, showRemettreButton = true, dateFilter, onFilterChange }) => {
  const [retours, setRetours] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [sortOrder, setSortOrder] = useState('desc');
  const [isTableView, setIsTableView] = useState(true);

  // États temporaires pour les filtres
  const [tempFilterDateDebut, setTempFilterDateDebut] = useState(dateFilter?.dateDebut || '');
  const [tempFilterDateFin, setTempFilterDateFin] = useState(dateFilter?.dateFin || '');

  // États appliqués (utilisés en fallback si dateFilter est absent)
  const [appliedDateDebut, setAppliedDateDebut] = useState('');
  const [appliedDateFin, setAppliedDateFin] = useState('');

  const [page, setPage] = useState(1);
  const itemsPerPage = 20;

  useEffect(() => {
    fetchRetours();
    // Sync temp states when dateFilter changes from outside
    if (dateFilter) {
      setTempFilterDateDebut(dateFilter.dateDebut || '');
      setTempFilterDateFin(dateFilter.dateFin || '');
      // On met aussi à jour les états appliqués internes pour que le filtrage client-side suive
      setAppliedDateDebut(dateFilter.dateDebut || '');
      setAppliedDateFin(dateFilter.dateFin || '');
    }
  }, [dateFilter]);

  const fetchRetours = async () => {
    try {
      setLoading(true);
      setError(null);
      const filters = {};
      const currentDebut = dateFilter?.dateDebut || appliedDateDebut;
      const currentFin = dateFilter?.dateFin || appliedDateFin;
      
      if (currentDebut) filters.dateDebut = currentDebut;
      if (currentFin) filters.dateFin = currentFin;
      
      const data = await getAllRetours(filters);
      setRetours(Array.isArray(data) ? data : []);
      setPage(1); // Reset to page 1 on fetch
    } catch (err) {
      console.error('Erreur chargement retours:', err);
      setError('Impossible de charger les retours');
      setRetours([]);
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = (retour) => {
    if (onViewDetails) {
      onViewDetails(retour);
    }
  };

  const handleRemettreEnStock = (retour) => {
    if (onRemettreEnStock) {
      onRemettreEnStock(retour);
    }
  };

  const hasActiveFilters = !!(dateFilter?.dateDebut || dateFilter?.dateFin || appliedDateDebut || appliedDateFin);

  const handleOpenFilter = () => {
    setTempFilterDateDebut(dateFilter?.dateDebut || '');
    setTempFilterDateFin(dateFilter?.dateFin || '');
    setShowFilterModal(true);
  };

  const handleApplyFilters = () => {
    setAppliedDateDebut(tempFilterDateDebut);
    setAppliedDateFin(tempFilterDateFin);

    // Update global date filter if changed
    if (onFilterChange) {
      onFilterChange({
        ...dateFilter,
        dateDebut: tempFilterDateDebut,
        dateFin: tempFilterDateFin,
        period: (tempFilterDateDebut || tempFilterDateFin) ? 'custom' : dateFilter.period
      });
    } else {
      // Si pas de onFilterChange (cas AdminDashboard), on force le refetch ici
      fetchRetours();
    }

    setPage(1); // Reset to page 1
    setShowFilterModal(false);
  };

  const handleResetFilters = () => {
    setTempFilterDateDebut('');
    setTempFilterDateFin('');
  };

  const handleClearAllFilters = () => {
    setSearchTerm('');
    setAppliedDateDebut('');
    setAppliedDateFin('');
    
    if (onFilterChange) {
      onFilterChange({
        period: 'all',
        dateDebut: '',
        dateFin: ''
      });
    }
    setPage(1); // Reset to page 1
  };

  const filteredRetours = useMemo(() => {
    const filtered = retours.filter(retour => {
      const matchesSearch =
        retour.id_formate?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        retour.ligneCommande?.produit?.nom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        retour.motif?.toLowerCase().includes(searchTerm.toLowerCase());

      // Filtre par date robuste (client-side pour garantir l'intervalle)
      let matchesDate = true;
      const currentDebut = dateFilter?.dateDebut || appliedDateDebut;
      const currentFin = dateFilter?.dateFin || appliedDateFin;

      if (currentDebut || currentFin) {
        const itemDate = new Date(retour.date_traitement || retour.createdAt);
        
        if (currentDebut) {
          const [y, m, d] = currentDebut.split('-').map(Number);
          const debutObj = new Date(y, m - 1, d, 0, 0, 0, 0);
          if (itemDate < debutObj) matchesDate = false;
        }
        
        if (currentFin && matchesDate) {
          const [y, m, d] = currentFin.split('-').map(Number);
          const finObj = new Date(y, m - 1, d, 23, 59, 59, 999);
          if (itemDate > finObj) matchesDate = false;
        }
      }

      return matchesSearch && matchesDate;
    });

    return filtered.sort((a, b) => {
      const dateA = new Date(a.date_traitement || a.createdAt);
      const dateB = new Date(b.date_traitement || b.createdAt);
      return sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
    });
  }, [retours, searchTerm, sortOrder]);

  // Pagination logic
  const totalPages = Math.ceil(filteredRetours.length / itemsPerPage);
  const paginatedRetours = useMemo(() => {
    const start = (page - 1) * itemsPerPage;
    return filteredRetours.slice(start, start + itemsPerPage);
  }, [filteredRetours, page]);


  if (loading) {
    return (
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 p-8 transition-colors">
        <div className="flex justify-center items-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-3 text-gray-600 dark:text-slate-400">Chargement des retours...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 p-8 transition-colors">
        <div className="text-center text-red-600 dark:text-red-400">
          <svg className="w-12 h-12 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="font-semibold">{error}</p>
          <button
            onClick={fetchRetours}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm dark:shadow-soft-dark border border-gray-200 dark:border-slate-700 transition-colors">
      <div className="p-6 border-b border-gray-200 dark:border-slate-700 transition-colors">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <SearchBar
              value={searchTerm}
              onChange={(val) => { setSearchTerm(val); setPage(1); }}
              placeholder="Rechercher par ID retour, produit ou motif..."
            />
          </div>
          <button
            onClick={() => { setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc'); setPage(1); }}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-600 rounded-lg transition-colors border border-transparent dark:border-slate-600"
            title={sortOrder === 'desc' ? 'Trier du plus ancien au plus récent' : 'Trier du plus récent au plus ancien'}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {sortOrder === 'desc' ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h13M3 8h9m-9 4h9m5-4v12m0 0l-4-4m4 4l4-4" />
              )}
            </svg>
            {sortOrder === 'desc' ? 'Plus récent' : 'Plus ancien'}
          </button>
          <button
            onClick={handleOpenFilter}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${hasActiveFilters
              ? 'bg-blue-500 text-white hover:bg-blue-600 shadow-sm shadow-blue-500/20 transition-all'
              : 'bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-600 border border-transparent dark:border-slate-600 transition-colors'
              }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
            </svg>
            Filtres
            {hasActiveFilters && (
              <span className="ml-1 px-2 py-0.5 text-xs bg-white text-blue-600 rounded-full font-semibold">
              {[dateFilter?.dateDebut, dateFilter?.dateFin].filter(Boolean).length}
              </span>
            )}
          </button>
          {(hasActiveFilters || searchTerm) && (
            <button
              onClick={handleClearAllFilters}
              className="px-4 py-2 text-sm font-medium text-gray-600 dark:text-slate-400 bg-gray-100 dark:bg-slate-700/50 hover:bg-gray-200 dark:hover:bg-slate-600 rounded-lg transition-colors border border-transparent dark:border-slate-600"
            >
              Réinitialiser
            </button>
          )}

          {/* View Toggle - Hidden on Mobile */}
          <div className="hidden md:flex bg-gray-100 dark:bg-slate-700 rounded-lg p-1 border border-transparent dark:border-slate-600 ml-2 transition-colors">
            <button
              onClick={() => setIsTableView(false)}
              className={`p-1.5 rounded-md transition-all ${!isTableView ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`}
              title="Vue Cartes"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
              </svg>
            </button>
            <button
              onClick={() => setIsTableView(true)}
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
        title="Filtrer les retours"
      >
        <div className="space-y-4 text-slate-900 dark:text-slate-100">

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">Date début</label>
            <input
              type="date"
              value={tempFilterDateDebut}
              onChange={(e) => setTempFilterDateDebut(e.target.value)}
              max={tempFilterDateFin || undefined}
              className="w-full px-3 py-2 bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-slate-900 dark:text-slate-100 transition-colors"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">Date fin</label>
            <input
              type="date"
              value={tempFilterDateFin}
              onChange={(e) => setTempFilterDateFin(e.target.value)}
              min={tempFilterDateDebut || undefined}
              className="w-full px-3 py-2 bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-slate-900 dark:text-slate-100 transition-colors"
            />
          </div>
        </div>
      </FilterModal>
      {/* Unified View for Mobile and Desktop */}
      <div className={`${isTableView ? 'md:hidden' : ''} p-4`}>
        {/* Card View - Used for mobile always, and optionally for desktop */}
        <div className={`grid grid-cols-1 ${!isTableView ? 'md:grid-cols-2 xl:grid-cols-3' : ''} gap-4`}>
          {paginatedRetours.length > 0 ? paginatedRetours.map((retour) => {
            const { date, time } = formatDateTimeSplit(retour.date_traitement || retour.createdAt);

            return (
              <div key={`card-${retour._id}`} className="dashboard-card p-6 space-y-4 hover:shadow-xl transition-all duration-300 border-l-4 border-l-orange-500">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <CodeBadge item={retour} type="RET" size="sm" />
                    <div className="text-lg font-bold text-slate-900 dark:text-white leading-tight mt-1">
                      {retour.ligneCommande?.produit?.nom || 'Produit inconnu'}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 py-4 border-y border-slate-100 dark:border-slate-700/50">
                   <div>
                     <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Quantité</p>
                       <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                        {retour.quantite_lots ? `${retour.quantite_lots} ${retour.ligneCommande?.lot?.nom || 'Lot'} (x${retour.ligneCommande?.lot?.quantite_unitaire || '?'})` : `${retour.quantite} unités`}
                      </p>
                   </div>
                   <div className="text-right">
                     <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Date</p>
                     <p className="text-xs font-bold text-slate-600 dark:text-slate-400">{date}</p>
                     <p className="text-[10px] text-slate-400">{time}</p>
                   </div>
                </div>

                <div className="space-y-3">
                   <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Motif de retour</p>
                   <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 italic">
                     "{retour.motif?.replace(/^Échec de livraison:\s*/i, '')}"
                   </p>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => handleViewDetails(retour)}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-slate-200 rounded-xl font-bold text-xs border border-transparent dark:border-slate-600 transition-all hover:bg-gray-200 dark:hover:bg-slate-600 hover:shadow-md active:scale-95"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                    Détail
                  </button>
                  {showRemettreButton && retour.statut?.toLowerCase() === 'traite' && (retour.quantite_remise_stock || 0) < retour.quantite && (
                    <button
                      onClick={() => handleRemettreEnStock(retour)}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-emerald-600 text-white rounded-xl font-bold text-xs shadow-lg shadow-emerald-500/20 transition-all hover:bg-emerald-700 hover:shadow-emerald-500/40 active:scale-95"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                      Remettre
                    </button>
                  )}
                </div>
              </div>
            );
          }) : (
            <div className="col-span-full py-16 text-center">
              <span className="text-4xl mb-4 block">📦</span>
              <p className="text-slate-500 font-bold uppercase tracking-widest text-xs">Aucun retour trouvé</p>
            </div>
          )}
        </div>
      </div>

      {/* Desktop Table View */}
      <div className={`hidden ${isTableView ? 'md:block' : ''} overflow-x-auto border-t border-gray-200 dark:border-slate-700 rounded-lg transition-colors`}>
        <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-700">
          <thead className="bg-gray-50 dark:bg-slate-900/50">
            <tr className="divide-x divide-gray-200 dark:divide-slate-700">
              <th className="px-4 py-3 text-left text-xs font-bold text-gray-500 dark:text-slate-400 capitalize transition-colors">
                ID Retour
              </th>
              <th className="px-4 py-3 text-left text-xs font-bold text-gray-500 dark:text-slate-400 capitalize transition-colors">
                Produit
              </th>
              <th className="px-4 py-3 text-left text-xs font-bold text-gray-500 dark:text-slate-400 capitalize transition-colors">
                Quantité
              </th>
              <th className="px-4 py-3 text-left text-xs font-bold text-gray-500 dark:text-slate-400 capitalize transition-colors">
                Motif
              </th>

              <th className="px-4 py-3 text-left text-xs font-bold text-gray-500 dark:text-slate-400 capitalize transition-colors">
                Date
              </th>
              <th className="px-4 py-3 text-center text-xs font-bold text-gray-500 dark:text-slate-400 capitalize transition-colors">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-slate-800 divide-y divide-gray-200 dark:divide-slate-700 transition-colors">
            {paginatedRetours.length > 0 ? paginatedRetours.map((retour) => {
              const pourcentageRemisEnStock = retour.quantite > 0
                ? Math.round(((retour.quantite_remise_stock || 0) / retour.quantite) * 100)
                : 0;

              return (
                <tr key={retour._id} className="hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors divide-x divide-gray-200 dark:divide-slate-700">
                  <td className="px-4 py-4 whitespace-nowrap">
                    <CodeBadge item={retour} type="RET" size="sm" />
                  </td>
                  <td className="px-4 py-4">
                    <div className="text-sm font-bold text-gray-900 dark:text-slate-100 transition-colors">
                      {retour.ligneCommande?.produit?.nom || 'Produit inconnu'}
                    </div>
                    {retour.ligneCommande?.lot && (
                      <div className="text-xs text-gray-500 dark:text-slate-500 transition-colors">
                        Lot: {retour.ligneCommande.lot.nom}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap">
                    <div className="text-sm font-semibold text-gray-900 dark:text-slate-100 transition-colors">
                      {retour.quantite_lots ? (
                        <span>{retour.quantite_lots} {retour.ligneCommande?.lot?.nom || 'Lot'} (x{retour.ligneCommande?.lot?.quantite_unitaire || '?'})</span>
                      ) : (
                        <span>{retour.quantite} unités</span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-4 min-w-[120px]">
                    <div className="text-sm text-gray-900 dark:text-slate-100 transition-colors max-w-[150px] whitespace-normal leading-relaxed" title={retour.motif?.replace(/^Échec de livraison:\s*/i, '')}>
                      {retour.motif?.replace(/^Échec de livraison:\s*/i, '')}
                    </div>
                  </td>


                  <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-slate-400 transition-colors duration-150">
                    {(() => {
                      const d = retour.date_traitement || retour.createdAt;
                      const { date, time } = formatDateTimeSplit(d);

                      return (
                        <div className="flex flex-col">
                          <span className="font-semibold text-gray-900 dark:text-slate-100 transition-colors">{date}</span>
                          <span className="text-xs text-gray-500 dark:text-slate-500 transition-colors">{time}</span>
                        </div>
                      );
                    })()}
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => handleViewDetails(retour)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 dark:bg-slate-700 border border-transparent dark:border-slate-600 text-gray-700 dark:text-slate-200 rounded-lg hover:bg-gray-200 dark:hover:bg-slate-600 transition-all duration-200 text-xs font-bold"
                        title="Voir les détails du retour"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                        Détail
                      </button>
                      {showRemettreButton && retour.statut?.toLowerCase() === 'traite' && (retour.quantite_remise_stock || 0) < retour.quantite && (
                        <button
                          onClick={() => handleRemettreEnStock(retour)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 dark:bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 dark:hover:bg-emerald-500 transition-all duration-200 text-xs font-bold shadow-sm shadow-emerald-500/20"
                          title="Remettre en stock"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                          </svg>
                          Remettre
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            }) : (
              <tr>
                <td colSpan="7" className="px-4 py-12 text-center text-gray-500 dark:text-slate-400 bg-white dark:bg-slate-800 transition-colors">
                  {searchTerm ? (
                    <div className="flex flex-col items-center gap-2">
                      <span className="text-3xl">🔍</span>
                      <p className="font-semibold text-gray-400 uppercase tracking-widest text-xs">Aucun résultat trouvé</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-2">
                      <span className="text-3xl">📦</span>
                      <p className="font-semibold text-gray-400 uppercase tracking-widest text-xs">Aucun retour disponible</p>
                    </div>
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination UI */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-900/30 transition-colors">
          <p className="text-sm text-gray-500">
            <span className="font-semibold text-gray-700">{filteredRetours.length}</span> retour(s) au total
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="px-3 py-1.5 text-sm bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 rounded-lg disabled:opacity-40 text-slate-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-600 transition-colors shadow-sm"
            >
              ← Préc.
            </button>
            <span className="text-sm font-medium text-gray-700 px-2">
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

      {filteredRetours.length > 0 && totalPages <= 1 && (
        <div className="px-6 py-4 bg-gray-50/50 dark:bg-slate-900/30 border-t border-gray-100 dark:border-slate-700 flex justify-between items-center transition-colors">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
            {filteredRetours.length} / {retours.length} retours
          </p>
          <div className="flex gap-1">
            <div className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse" />
            <div className="w-1.5 h-1.5 rounded-full bg-orange-300" />
          </div>
        </div>
      )}
    </div>
  );
};

export default memo(RetoursTable);