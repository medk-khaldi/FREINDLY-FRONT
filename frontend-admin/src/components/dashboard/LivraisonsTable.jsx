import { useState, useMemo } from 'react';
import SearchBar from '../common/SearchBar';
import FilterModal from '../common/FilterModal';
import CodeBadge from '../common/CodeBadge';
import { getLivraisonCode, getFormattedLivraisonCode, getCommandeCode, getFormattedCommandeCode, getVoyageCode, getFormattedVoyageCode } from '../../utils/codeUtils';

const LivraisonsTable = ({ livraisons, onDelete, onViewDetails, onAssignVoyage, onSplit, readOnly = false }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [sortOrder, setSortOrder] = useState('desc'); // 'desc' = plus récent en premier, 'asc' = plus ancien en premier

  // États temporaires
  const [tempFilterStatus, setTempFilterStatus] = useState('all');
  const [tempFilterDateDebut, setTempFilterDateDebut] = useState('');
  const [tempFilterDateFin, setTempFilterDateFin] = useState('');

  // États appliqués
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterDateDebut, setFilterDateDebut] = useState('');
  const [filterDateFin, setFilterDateFin] = useState('');

  const [page, setPage] = useState(1);
  const [isTableView, setIsTableView] = useState(true);
  const itemsPerPage = 20;

  const hasActiveFilters = filterStatus !== 'all' || filterDateDebut || filterDateFin;

  const handleOpenFilter = () => {
    setTempFilterStatus(filterStatus);
    setTempFilterDateDebut(filterDateDebut);
    setTempFilterDateFin(filterDateFin);
    setShowFilterModal(true);
  };

  const handleApplyFilters = () => {
    setFilterStatus(tempFilterStatus);
    setFilterDateDebut(tempFilterDateDebut);
    setFilterDateFin(tempFilterDateFin);
    setPage(1); // Reset to page 1
    setShowFilterModal(false);
  };

  const handleResetFilters = () => {
    setTempFilterStatus('all');
    setTempFilterDateDebut('');
    setTempFilterDateFin('');
  };

  const handleClearAllFilters = () => {
    setSearchTerm('');
    setFilterStatus('all');
    setFilterDateDebut('');
    setFilterDateFin('');
    setPage(1); // Reset to page 1
  };

  const filteredLivraisons = useMemo(() => {
    const filtered = livraisons.filter(livraison => {
      const livraisonCode = getLivraisonCode(livraison);
      const formattedLivraisonCode = getFormattedLivraisonCode(livraison);
      const commandeCode = getCommandeCode(livraison.commande);
      const formattedCommandeCode = getFormattedCommandeCode(livraison.commande);

      const matchesSearch =
        livraison._id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        livraisonCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        formattedLivraisonCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        commandeCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        formattedCommandeCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        livraison.commande?._id?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus = filterStatus === 'all' || livraison.statut === filterStatus;

      // Filtrage par intervalle de dates
      let matchesDate = true;
      if (filterDateDebut || filterDateFin) {
        const livraisonDate = livraison.date_creation || livraison.createdAt;
        if (!livraisonDate) {
          matchesDate = false;
        } else {
          const livraisonDateObj = new Date(livraisonDate);

          if (filterDateDebut) {
            const dateDebut = new Date(filterDateDebut);
            dateDebut.setHours(0, 0, 0, 0);
            if (livraisonDateObj < dateDebut) matchesDate = false;
          }

          if (filterDateFin) {
            const dateFin = new Date(filterDateFin);
            dateFin.setHours(23, 59, 59, 999);
            if (livraisonDateObj > dateFin) matchesDate = false;
          }
        }
      }

      return matchesSearch && matchesStatus && matchesDate;
    });

    return filtered.sort((a, b) => {
      // Tri par date de création
      let dateA, dateB;

      if (a.createdAt) {
        dateA = new Date(a.createdAt);
      } else if (a.date_creation) {
        dateA = new Date(a.date_creation);
      } else if (a._id) {
        dateA = new Date(parseInt(a._id.substring(0, 8), 16) * 1000);
      } else {
        dateA = new Date(0);
      }

      if (b.createdAt) {
        dateB = new Date(b.createdAt);
      } else if (b.date_creation) {
        dateB = new Date(b.date_creation);
      } else if (b._id) {
        dateB = new Date(parseInt(b._id.substring(0, 8), 16) * 1000);
      } else {
        dateB = new Date(0);
      }

      return sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
    });
  }, [livraisons, searchTerm, filterStatus, filterDateDebut, filterDateFin, sortOrder]);

  // Pagination logic
  const totalPages = Math.ceil(filteredLivraisons.length / itemsPerPage);
  const paginatedLivraisons = useMemo(() => {
    const start = (page - 1) * itemsPerPage;
    return filteredLivraisons.slice(start, start + itemsPerPage);
  }, [filteredLivraisons, page]);

  const getStatusConfig = (statut, percentage = null) => {
    const configs = {
      'EN_ATTENTE': { label: 'En attente', color: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400 border border-yellow-200 dark:border-yellow-800/50', icon: '⏱' },
      'EN_COURS': {
        label: 'En cours',
        color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800/50',
        iconSvg: (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1-1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1M5 17a2 2 0 104 0m-4 0a2 2 0 114 0m6 0a2 2 0 104 0m-4 0a2 2 0 114 0" />
          </svg>
        )
      },
      'LIVREE': { label: 'Livrée', color: 'bg-blue-600 dark:bg-blue-500 text-white', icon: '✓' },
      'ECHEC': { label: 'Échec', color: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800/50', icon: '✕' },
      'ANNULEE': { label: 'Annulée', color: 'bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-slate-300 border border-gray-200 dark:border-slate-600', icon: '⊘' }
    };
    
    const config = { ...(configs[statut] || configs['EN_ATTENTE']) };
    
    if (percentage && percentage > 0 && percentage < 100) {
      config.label = `${config.label} (${percentage}%)`;
    }
    
    return config;
  };

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm dark:shadow-soft-dark border border-gray-200 dark:border-slate-700 transition-colors">
      <div className="p-6 border-b border-gray-200 dark:border-slate-700 transition-colors">
        <div className="flex flex-col gap-3">
          <div className="flex-1">
            <SearchBar
              value={searchTerm}
              onChange={(val) => { setSearchTerm(val); setPage(1); }}
              placeholder="Rechercher par ID livraison ou commande..."
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => { setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc'); setPage(1); }}
              className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold bg-slate-50 dark:bg-slate-700/50 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-600 rounded-xl transition-all border border-slate-200 dark:border-slate-700 shadow-sm"
              title={sortOrder === 'desc' ? 'Trier du plus ancien au plus récent' : 'Trier du plus récent au plus ancien'}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
              className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl transition-all ${hasActiveFilters
                  ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-200 dark:shadow-none border border-blue-700'
                  : 'bg-slate-50 dark:bg-slate-700/50 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-600 border border-slate-200 dark:border-slate-700 shadow-sm'
                }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
              </svg>
              Filtres
              {hasActiveFilters && (
                <span className="ml-1 px-1.5 py-0.5 text-[10px] bg-white text-blue-600 rounded-full font-black">
                  {[filterStatus !== 'all', filterDateDebut, filterDateFin].filter(Boolean).length}
                </span>
              )}
            </button>
            {(hasActiveFilters || searchTerm) && (
              <button
                onClick={handleClearAllFilters}
                className="flex-1 md:flex-none px-4 py-2.5 text-xs font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-700/30 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-xl transition-all border border-slate-200 dark:border-slate-700"
              >
                Réinitialiser
              </button>
            )}
          </div>
          
          {/* View Toggle - Hidden on Mobile */}
          <div className="hidden md:flex bg-slate-100 dark:bg-slate-700/50 rounded-xl p-1 border border-slate-200 dark:border-slate-700 ml-2">
            <button
              onClick={() => setIsTableView(false)}
              className={`p-2 rounded-lg transition-all ${!isTableView ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`}
              title="Vue Cartes"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
              </svg>
            </button>
            <button
              onClick={() => setIsTableView(true)}
              className={`p-2 rounded-lg transition-all ${isTableView ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`}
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
        title="Filtrer les livraisons"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">Statut</label>
            <select
              value={tempFilterStatus}
              onChange={(e) => setTempFilterStatus(e.target.value)}
              className="w-full px-3 py-2 bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-slate-900 dark:text-slate-100 transition-colors"
            >
              <option value="all">Tous les statuts</option>
              <option value="EN_ATTENTE">En attente</option>
              <option value="EN_COURS">En cours</option>
              <option value="LIVREE">Livrée</option>
              <option value="ANNULEE">Annulée</option>
              <option value="ECHEC">Échec</option>
            </select>
          </div>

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
      <div className="block md:hidden">
        {/* Mobile Card List View (Always on mobile, optional on desktop if !isTableView) */}
        <div className="p-4 space-y-4">
        {paginatedLivraisons.length > 0 ? paginatedLivraisons.map((livraison) => {
          const totalProducts = livraison.lignesLivraison?.length || 0;
          const echecProducts = livraison.lignesLivraison?.filter(l => l.statut_produit === 'ECHEC').length || 0;
          const deliveredProducts = totalProducts - echecProducts;
          const percentage = totalProducts > 0 ? Math.round((deliveredProducts / totalProducts) * 100) : 0;
          
          const statusConfig = getStatusConfig(livraison.statut, percentage);
          const d = livraison.date_creation || livraison.createdAt;
          const dateStr = d ? new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' }) : 'N/A';
          const timeStr = d ? new Date(d).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '';

          return (
            <div key={`mobile-${livraison._id}`} className="dashboard-card p-5 space-y-4">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <CodeBadge item={livraison} type="LIV" size="sm" />
                    <span className="text-slate-300 dark:text-slate-600">/</span>
                    <CodeBadge item={livraison.commande} type="CMD" size="xs" />
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1 mt-1">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    {dateStr} à {timeStr}
                  </div>
                </div>
                <span className={`px-3 py-1 inline-flex items-center text-[10px] leading-5 font-bold rounded-full border shadow-sm ${statusConfig.color}`}>
                   {statusConfig.iconSvg || statusConfig.icon}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 py-3 border-y border-slate-100 dark:border-slate-700/50">
                 <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Paiement</p>
                    {(() => {
                      const isCard = livraison.commande?.mode_paiement === 'CARTE';
                      const isPayee = livraison.statut_paiement === 'PAYEE' || isCard;
                      const isPartiel = livraison.statut_paiement === 'PARTIELLEMENT_PAYEE';
                      return (
                        <div className="flex flex-col gap-1">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold w-fit border ${
                            isPayee 
                              ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 border-green-200 dark:border-green-800/50' 
                              : isPartiel 
                                ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800/50' 
                                : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-400 border-slate-200 dark:border-slate-700/50'
                          }`}>
                            {isPayee ? 'PAYÉE' : isPartiel ? 'PARTIEL' : 'NON PAYÉE'}
                          </span>
                          <span className="text-xs font-black text-slate-900 dark:text-white">
                            {(isCard ? (livraison.montant_total || 0) : (livraison.montant_paye || 0)).toLocaleString()} DT
                          </span>
                          {/* Affichage des méthodes de paiement */}
                          <div className="flex flex-wrap gap-1 mt-1">
                            {isCard ? (
                              <span className="text-[8px] font-black text-purple-700 dark:text-purple-300 bg-purple-100 dark:bg-purple-900/30 border border-purple-200 dark:border-purple-800/50 px-1.5 py-0.5 rounded uppercase tracking-tighter flex items-center gap-1">
                                💳 Carte (Stripe)
                              </span>
                            ) : livraison.paiements && livraison.paiements.length > 0 ? (
                              [...new Set(livraison.paiements.map(p => p.methode))].map(methode => (
                                <span key={methode} className="text-[8px] font-black text-slate-500 dark:text-slate-400 bg-slate-100/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 rounded uppercase tracking-tighter">
                                  {methode === 'ESPECES' ? '💶' : methode === 'CHEQUE' ? '✍️' : '🏦'} {methode}
                                </span>
                              ))
                            ) : livraison.methode_paiement ? (
                              <span className="text-[8px] font-black text-slate-500 dark:text-slate-400 bg-slate-100/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 rounded uppercase tracking-tighter">
                                {livraison.methode_paiement}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      );
                    })()}
                 </div>
                 <div className="text-right">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Voyage</p>
                    {livraison.voyage ? (
                      <div className="flex justify-end">
                        <CodeBadge item={typeof livraison.voyage === 'object' ? livraison.voyage : { _id: livraison.voyage }} type="VOY" size="xs" />
                      </div>
                    ) : (
                      !readOnly ? (
                        <button onClick={() => onAssignVoyage(livraison)} className="text-xs font-bold text-brand-600 hover:underline">+ Assigner</button>
                      ) : (
                        <span className="text-xs text-slate-400 font-medium italic">Non assigné</span>
                      )
                    )}
                 </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => onViewDetails(livraison)}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white dark:bg-brand-500 dark:hover:bg-brand-400 rounded-xl font-black text-[10px] border border-brand-500 dark:border-brand-400 shadow-md hover:shadow-lg active:scale-95 transition-all uppercase tracking-[0.1em]"
                >
                  Détails
                </button>
                
                {!readOnly && (
                  <>
                    {livraison.statut !== 'LIVREE' && livraison.statut !== 'ANNULEE' && (
                      <button
                        onClick={() => onDelete(livraison._id)}
                        className="flex items-center justify-center gap-2 px-4 py-2.5 bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 rounded-xl font-black text-[10px] border border-rose-200 dark:border-rose-900/50 transition-all active:scale-95 uppercase tracking-[0.1em]"
                      >
                        Annuler
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          );
        }) : (
          <div className="dashboard-card p-12 text-center">
            <span className="text-4xl mb-4 block">🚚</span>
            <p className="text-slate-500 font-bold uppercase tracking-widest text-xs">Aucune livraison</p>
          </div>
        )}
        </div>
      </div>

      {/* Desktop View (Conditional Cards or Table) */}
      <div className={`hidden md:block ${!isTableView ? 'p-6 grid grid-cols-1 xl:grid-cols-2 gap-6' : ''}`}>
        {!isTableView ? (
          /* Cards on Desktop (2 columns) */
          paginatedLivraisons.map((livraison) => {
            const totalProducts = livraison.lignesLivraison?.length || 0;
            const echecProducts = livraison.lignesLivraison?.filter(l => l.statut_produit === 'ECHEC').length || 0;
            const deliveredProducts = totalProducts - echecProducts;
            const percentage = totalProducts > 0 ? Math.round((deliveredProducts / totalProducts) * 100) : 0;
            
            const statusConfig = getStatusConfig(livraison.statut, percentage);
            const d = livraison.date_creation || livraison.createdAt;
            const dateStr = d ? new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' }) : 'N/A';
            const timeStr = d ? new Date(d).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '';

            return (
              <div key={`desktop-card-${livraison._id}`} className="dashboard-card p-6 space-y-4 hover:shadow-xl transition-all duration-300 border-l-4 border-l-emerald-500">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <CodeBadge item={livraison} type="LIV" size="sm" />
                      <span className="text-slate-300">/</span>
                      <CodeBadge item={livraison.commande} type="CMD" size="xs" />
                    </div>
                    <div className="text-xs text-slate-500 font-medium flex items-center gap-1">
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      {dateStr} à {timeStr}
                    </div>
                  </div>
                  <span className={`px-4 py-1.5 inline-flex items-center text-xs font-black rounded-full border shadow-sm ${statusConfig.color}`}>
                    <span className="mr-2">{statusConfig.iconSvg || statusConfig.icon}</span>
                    <span className="uppercase tracking-widest">{statusConfig.label}</span>
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-6 py-4 border-y border-slate-100 dark:border-slate-700/50">
                  <div className="space-y-3">
                    {(() => {
                      const isCard = livraison.commande?.mode_paiement === 'CARTE';
                      const isPayee = livraison.statut_paiement === 'PAYEE' || isCard;
                      const isPartiel = livraison.statut_paiement === 'PARTIELLEMENT_PAYEE';
                      return (
                        <>
                          <div>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Paiement</p>
                            <div className="flex flex-col gap-1">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold w-fit border ${
                                isPayee 
                                  ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 border-green-200 dark:border-green-800/50' 
                                  : isPartiel
                                    ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800/50'
                                    : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-400 border-slate-200 dark:border-slate-700/50'
                              }`}>
                                {isPayee ? 'PAYÉE' : isPartiel ? 'PARTIEL' : 'NON PAYÉE'}
                              </span>
                              <span className="text-sm font-black text-slate-900 dark:text-white">
                                {(isCard ? (livraison.montant_total || 0) : (livraison.montant_paye || 0)).toLocaleString()} DT
                              </span>
                            </div>
                          </div>
                          <div>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Méthodes</p>
                            <div className="flex flex-wrap gap-1">
                              {isCard ? (
                                <span className="text-[9px] font-bold bg-purple-50 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 border border-purple-200 dark:border-purple-800/50 px-1.5 py-0.5 rounded uppercase flex items-center gap-1">
                                  💳 Carte
                                </span>
                              ) : livraison.paiements?.map(p => (
                                <span key={p._id} className="text-[9px] font-bold bg-slate-50 dark:bg-slate-900/50 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 rounded uppercase">
                                  {p.methode === 'ESPECES' ? '💶' : p.methode === 'CHEQUE' ? '✍️' : '🏦'} {p.methode}
                                </span>
                              ))}
                            </div>
                          </div>
                        </>
                      );
                    })()}
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Voyage Assigné</p>
                    {livraison.voyage ? (
                      <div className="flex justify-end">
                        <CodeBadge item={typeof livraison.voyage === 'object' ? livraison.voyage : { _id: livraison.voyage }} type="VOY" size="sm" />
                      </div>
                    ) : (
                      !readOnly ? (
                        <button onClick={() => onAssignVoyage(livraison)} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-lg text-xs font-bold hover:bg-blue-100 dark:hover:bg-blue-800 border border-blue-100 dark:border-blue-800/50 transition-colors">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                          </svg>
                          Assigner
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400 dark:text-slate-500 font-medium italic transition-colors">Non assigné</span>
                      )
                    )}
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => onViewDetails(livraison)}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white dark:bg-brand-500 dark:hover:bg-brand-400 rounded-xl font-black text-[10px] border border-brand-500 dark:border-brand-400 shadow-md hover:shadow-lg active:scale-95 transition-all uppercase tracking-[0.1em]"
                  >
                    Voir Détails
                  </button>
                  
                  {!readOnly && (
                    <>
                      {livraison.statut !== 'LIVREE' && livraison.statut !== 'ANNULEE' && (
                        <button
                          onClick={() => onDelete(livraison._id)}
                          className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 rounded-xl font-black text-[10px] border border-rose-200 dark:border-rose-900/50 transition-all active:scale-95 uppercase tracking-[0.1em]"
                        >
                          Annuler Livraison
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })
        ) : (
          /* Table View on Desktop */
          <div className="border border-gray-200 dark:border-slate-700 rounded-xl overflow-hidden transition-colors shadow-sm">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-700">
          <thead className="bg-gray-50 dark:bg-slate-900/50">
            <tr className="divide-x divide-gray-200 dark:divide-slate-700">
              <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Livraison
              </th>
              <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Commande
              </th>
              <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Voyage
              </th>
              <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Statut
              </th>
              <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Paiement
              </th>
              <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Date et Heure
              </th>
              <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-slate-800 divide-y divide-gray-200 dark:divide-slate-700">
            {paginatedLivraisons.length > 0 ? paginatedLivraisons.map((livraison) => {
              const totalProducts = livraison.lignesLivraison?.length || 0;
              const echecProducts = livraison.lignesLivraison?.filter(l => l.statut_produit === 'ECHEC').length || 0;
              const deliveredProducts = totalProducts - echecProducts;
              const percentage = totalProducts > 0 ? Math.round((deliveredProducts / totalProducts) * 100) : 0;
              
              const statusConfig = getStatusConfig(livraison.statut, percentage);

              return (
                <tr key={livraison._id} className="hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors divide-x divide-gray-200 dark:divide-slate-700">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div>
                        <CodeBadge item={livraison} type="LIV" size="xs" />
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <CodeBadge item={livraison.commande} type="CMD" size="xs" />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {livraison.voyage ? (
                      <CodeBadge
                        item={typeof livraison.voyage === 'object' ? livraison.voyage : { _id: livraison.voyage }}
                        type="VOY"
                        size="xs"
                      />
                    ) : (
                      !readOnly ? (
                        <button
                          onClick={() => onAssignVoyage(livraison)}
                          className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-800 font-bold hover:underline"
                        >
                          + Assigner
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400 italic">Non assigné</span>
                      )
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-3 py-1 inline-flex items-center text-[10px] font-bold rounded-full border shadow-sm ${statusConfig.color}`}>
                      <span className="mr-1.5 opacity-80">{statusConfig.iconSvg || statusConfig.icon}</span>
                      <span className="uppercase tracking-widest">{statusConfig.label}</span>
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex flex-col items-start gap-1">
                      {(() => {
                        const isCard = livraison.commande?.mode_paiement === 'CARTE';
                        const isPayee = livraison.statut_paiement === 'PAYEE' || isCard;
                        const isPartiel = livraison.statut_paiement === 'PARTIELLEMENT_PAYEE';
                        return (
                          <>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              isPayee ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-800/50' :
                                isPartiel ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800/50' :
                                  'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                            }`}>
                              {isPayee ? 'PAYÉE' : isPartiel ? 'PARTIEL' : 'NON PAYÉE'}
                            </span>
                            
                            <div className="flex flex-wrap gap-1 max-w-[150px]">
                              {isCard ? (
                                <span className="text-[8px] font-black text-purple-700 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800/50 px-1 py-0.5 rounded flex items-center gap-1 uppercase tracking-tighter">
                                  💳 Carte
                                </span>
                              ) : livraison.paiements && livraison.paiements.length > 0 ? (
                                [...new Set(livraison.paiements.map(p => p.methode))].map(methode => (
                                  <span key={methode} className="text-[8px] font-black text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 px-1 py-0.5 rounded flex items-center gap-1 uppercase tracking-tighter">
                                    {methode === 'ESPECES' ? '💶' : methode === 'CHEQUE' ? '✍️' : '🏦'} {methode}
                                  </span>
                                ))
                              ) : (
                                <span className="text-[8px] font-bold text-slate-400 uppercase">
                                  {livraison.methode_paiement || '—'}
                                </span>
                              )}
                            </div>

                            <span className="text-[10px] font-black text-slate-500 dark:text-slate-400">
                              {(isCard ? (livraison.montant_total || 0) : (livraison.montant_paye || 0)).toLocaleString()} / {(livraison.montant_total || 0).toLocaleString()} DT
                            </span>
                          </>
                        );
                      })()}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                    {(() => {
                      const d = livraison.date_creation || livraison.createdAt;
                      if (!d) return 'N/A';
                      const dateObj = new Date(d);
                      const dateStr = dateObj.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
                      const timeStr = dateObj.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
                      return (
                        <div className="flex flex-col">
                          <span className="font-bold text-slate-900 dark:text-slate-100">{dateStr}</span>
                          <span className="text-xs text-slate-500 dark:text-slate-500">{timeStr}</span>
                        </div>
                      );
                    })()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-left text-sm font-medium">
                    <div className="flex justify-start gap-1">
                      <button
                        onClick={() => onViewDetails(livraison)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 text-gray-700 dark:text-slate-200 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-700 hover:border-gray-400 dark:hover:border-slate-500 transition-all duration-200 text-xs font-bold shadow-sm whitespace-nowrap"
                        title="Détails"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                        Détails
                      </button>

                      {!readOnly && (
                        <>
                          {livraison.statut !== 'LIVREE' && livraison.statut !== 'ANNULEE' &&
                            (!livraison.voyage ||
                              (typeof livraison.voyage === 'object' && livraison.voyage.statut !== 'EN_COURS' && livraison.voyage.statut !== 'TERMINE')) && (
                              <button
                                onClick={() => onDelete(livraison._id)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-800 border border-red-300 dark:border-red-800 text-red-700 dark:text-red-400 rounded-lg hover:bg-red-50 transition-all duration-200 text-xs font-bold shadow-sm whitespace-nowrap"
                                title="Annuler"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                                Annuler
                              </button>
                            )}
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            }) : (
              <tr>
                <td colSpan="8" className="px-6 py-12 text-center text-gray-500 dark:text-slate-400 bg-white dark:bg-slate-800 transition-colors">
                  {searchTerm || filterStatus !== 'all' || filterDateDebut || filterDateFin ? 'Aucun résultat trouvé' : 'Aucune livraison disponible'}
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
          <p className="text-sm text-gray-500 dark:text-slate-400">
            <span className="font-semibold text-gray-700 dark:text-slate-200">{filteredLivraisons.length}</span> livraison(s) au total
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="px-3 py-1.5 text-sm bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 rounded-lg disabled:opacity-40 text-slate-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-600 transition-colors shadow-sm"
            >
              ← Préc.
            </button>
            <span className="text-sm font-medium text-gray-700 dark:text-slate-200 px-2">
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

      {filteredLivraisons.length > 0 && totalPages <= 1 && (
        <div className="px-6 py-4 bg-gray-50 dark:bg-slate-900/30 border-t border-gray-200 dark:border-slate-700 transition-colors">
          <p className="text-sm text-gray-600 dark:text-slate-400">
            Affichage de {filteredLivraisons.length} livraison{filteredLivraisons.length > 1 ? 's' : ''} sur {livraisons.length}
          </p>
        </div>
      )}
    </div>
  );
};

export default LivraisonsTable;