import React, { useState, useMemo } from 'react';
import SearchBar from '../common/SearchBar';
import FilterModal from '../common/FilterModal';
import { formatDateTimeSplit } from '../../utils/dateUtils';
import CodeBadge from '../common/CodeBadge';
import { getCommandeCode, getFormattedCommandeCode } from '../../utils/codeUtils';

const AdminOrdersTable = ({ orders, onViewDetails }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [sortOrder, setSortOrder] = useState('desc');

  // États temporaires
  const [tempFilterStatus, setTempFilterStatus] = useState('all');
  const [tempFilterDateDebut, setTempFilterDateDebut] = useState('');
  const [tempFilterDateFin, setTempFilterDateFin] = useState('');

  // États appliqués
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterDateDebut, setFilterDateDebut] = useState('');
  const [filterDateFin, setFilterDateFin] = useState('');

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
  };

  const filteredOrders = useMemo(() => {
    const filtered = orders.filter(order => {
      const commandeCode = getCommandeCode(order);
      const formattedCode = getFormattedCommandeCode(order);
      const matchesSearch =
        order._id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        commandeCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        formattedCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.pointDeVente?.nom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.pointDeVente?.adresse?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.client?.username?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.client?.nom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.client?.prenom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.adresse_livraison?.nom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.adresse_livraison?.prenom?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus = filterStatus === 'all' || order.statut?.toLowerCase() === filterStatus;

      // Filtrage par date
      let matchesDate = true;
      if (filterDateDebut || filterDateFin) {
        let orderDate;
        if (order.createdAt) {
          orderDate = new Date(order.createdAt);
        } else if (order.date_creation || order.date_commande) {
          orderDate = new Date(order.date_creation || order.date_commande);
        } else if (order._id) {
          orderDate = new Date(parseInt(order._id.substring(0, 8), 16) * 1000);
        } else {
          orderDate = new Date(0);
        }

        if (filterDateDebut) {
          const dateDebut = new Date(filterDateDebut);
          dateDebut.setHours(0, 0, 0, 0);
          if (orderDate < dateDebut) matchesDate = false;
        }

        if (filterDateFin) {
          const dateFin = new Date(filterDateFin);
          dateFin.setHours(23, 59, 59, 999);
          if (orderDate > dateFin) matchesDate = false;
        }
      }

      return matchesSearch && matchesStatus && matchesDate;
    });

    return filtered.sort((a, b) => {
      let dateA, dateB;

      if (a.createdAt) {
        dateA = new Date(a.createdAt);
      } else if (a.date_creation || a.date_commande) {
        dateA = new Date(a.date_creation || a.date_commande);
      } else if (a._id) {
        dateA = new Date(parseInt(a._id.substring(0, 8), 16) * 1000);
      } else {
        dateA = new Date(0);
      }

      if (b.createdAt) {
        dateB = new Date(b.createdAt);
      } else if (b.date_creation || b.date_commande) {
        dateB = new Date(b.date_creation || b.date_commande);
      } else if (b._id) {
        dateB = new Date(parseInt(b._id.substring(0, 8), 16) * 1000);
      } else {
        dateB = new Date(0);
      }

      return sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
    });
  }, [orders, searchTerm, filterStatus, filterDateDebut, filterDateFin, sortOrder]);

  const [page, setPage] = useState(1);
  const itemsPerPage = 20;

  // Pagination logic
  const totalPages = Math.ceil(filteredOrders.length / itemsPerPage);
  const paginatedOrders = useMemo(() => {
    const start = (page - 1) * itemsPerPage;
    return filteredOrders.slice(start, start + itemsPerPage);
  }, [filteredOrders, page]);

  const getStatusConfig = (status, pourcentage = null) => {
    const statusLower = status?.toLowerCase();
    const configs = {
      'en_attente': { label: 'En attente', color: 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800/50', icon: '⏱' },
      'en_cours': { label: 'En cours', color: 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800/50', icon: '⟳' },
      'preparee': { label: 'Préparée', color: 'bg-green-100 text-green-700 border-green-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800/50', icon: '✓' },
      'en_livraison': { label: 'En livraison', color: 'bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-900/30 dark:text-purple-300 dark:border-purple-800/50', icon: '🚚' },
      'livree': { label: 'Livrée', color: 'bg-blue-600 text-white border-blue-700 dark:bg-blue-500 dark:border-blue-400', icon: '✓✓' },
      'annulee': { label: 'Annulée', color: 'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800/50', icon: '✕' },
      'confirmee': { label: 'Confirmée', color: 'bg-emerald-600 text-white border-emerald-700 dark:bg-emerald-500 dark:border-emerald-400', icon: '🌟' },
      'echec': { label: 'Échec', color: 'bg-red-600 text-white border-red-700 dark:bg-red-500 dark:border-red-400', icon: '⚠️' }
    };

    const config = configs[statusLower] || configs['en_attente'];

    // Ajouter le pourcentage au label si disponible et > 0
    if (pourcentage && pourcentage > 0 && pourcentage < 100) {
      config.label = `${config.label} (${pourcentage}%)`;
    }

    return config;
  };

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 transition-colors duration-200">
      <div className="p-6 border-b border-gray-200 dark:border-slate-700">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <SearchBar
              value={searchTerm}
              onChange={(val) => { setSearchTerm(val); setPage(1); }}
              placeholder="Rechercher par code (CMD-XXXX) ou point de vente..."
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
              ? 'bg-blue-500 text-white hover:bg-blue-600'
              : 'bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-600 border border-transparent dark:border-slate-600'
              }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
            </svg>
            Filtres
            {hasActiveFilters && (
              <span className="ml-1 px-2 py-0.5 text-xs bg-white text-blue-600 rounded-full font-semibold">
                {[filterStatus !== 'all', filterDateDebut, filterDateFin].filter(Boolean).length}
              </span>
            )}
          </button>
          {(hasActiveFilters || searchTerm) && (
            <button
              onClick={handleClearAllFilters}
              className="px-4 py-2 text-sm font-medium text-gray-600 dark:text-slate-400 bg-gray-100 dark:bg-slate-700 hover:bg-gray-200 dark:hover:bg-slate-600 rounded-lg transition-colors border border-transparent dark:border-slate-600"
            >
              Réinitialiser
            </button>
          )}
        </div>
      </div>
      {/* Modal de filtrage */}
      <FilterModal
        isOpen={showFilterModal}
        onClose={() => setShowFilterModal(false)}
        onApply={() => { handleApplyFilters(); setPage(1); }}
        onReset={handleResetFilters}
        title="Filtrer les commandes"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Statut</label>
            <select
              value={tempFilterStatus}
              onChange={(e) => setTempFilterStatus(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="all">Tous les statuts</option>
              <option value="en_attente">En attente</option>
              <option value="preparee">Préparée</option>
              <option value="en_livraison">En livraison</option>
              <option value="livree">Livrée</option>
              <option value="annulee">Annulée</option>
              <option value="echec">Échec</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Date début</label>
            <input
              type="date"
              value={tempFilterDateDebut}
              onChange={(e) => setTempFilterDateDebut(e.target.value)}
              max={tempFilterDateFin || undefined}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Date fin</label>
            <input
              type="date"
              value={tempFilterDateFin}
              onChange={(e) => setTempFilterDateFin(e.target.value)}
              min={tempFilterDateDebut || undefined}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>
      </FilterModal>

      {/* Desktop Table View */}
      <div className="hidden md:block overflow-x-auto border border-gray-200 rounded-lg">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50 dark:bg-slate-900/50">
            <tr className="divide-x divide-gray-200 dark:divide-slate-700">
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">
                Commande
              </th>
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">
                Point de Vente
              </th>
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider w-32">
                Articles
              </th>
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider w-48">
                Statut
              </th>
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider w-48">
                Date et Heure
              </th>
              <th className="px-6 py-3 text-center text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-slate-800 divide-y divide-gray-200 dark:divide-slate-700">
            {paginatedOrders.length > 0 ? paginatedOrders.map((order) => {
              // Récupérer le pourcentage de livraison depuis le backend
              const pourcentageLivraison = order.pourcentage_livraison || order.statut_calcule?.pourcentage_livraison;
              const statutAffiche = order.statut_calcule || order.statut;
              const statusConfig = getStatusConfig(statutAffiche, pourcentageLivraison);

              return (
                <tr key={order._id} className="hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors divide-x divide-gray-200 dark:divide-slate-700">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div>
                        <CodeBadge item={order} type="CMD" size="xs" />
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    {order.pointDeVente ? (
                      <>
                        <div className="text-sm font-bold text-gray-900 dark:text-slate-100 leading-tight">
                          {order.pointDeVente.nom}
                        </div>
                        <div className="text-[11px] text-gray-500 dark:text-slate-400 font-medium truncate max-w-[200px]" title={order.pointDeVente.adresse}>
                          {order.pointDeVente.adresse || 'Sans adresse'}
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="text-sm font-bold text-indigo-600 dark:text-indigo-400 leading-tight">
                          {order.client?.username || order.adresse_livraison?.prenom ? `${order.adresse_livraison?.prenom} ${order.adresse_livraison?.nom}` : 'Client Particulier'}
                        </div>
                        <div className="text-[11px] text-gray-500 dark:text-slate-400 font-medium truncate max-w-[200px]">
                          {order.adresse_livraison?.telephone || order.client?.telephone || 'Pas de tél'}
                        </div>
                        <span className="inline-flex items-center mt-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-indigo-50 text-indigo-600 border border-indigo-100 uppercase tracking-tighter">
                          Client Particulier
                        </span>
                      </>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-semibold text-gray-700 dark:text-slate-300">
                      {order.lignesCommande?.length || 0} article(s)
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex flex-col gap-1">
                      <span className={`px-3 py-1 inline-flex items-center text-[10px] leading-5 font-bold rounded-full border shadow-sm ${statusConfig.color}`}>
                        <span className="mr-1.5 opacity-80">{statusConfig.icon}</span>
                        <span className="uppercase tracking-widest">{statusConfig.label}</span>
                      </span>

                      {/* Barre de progression si pourcentage disponible */}
                      {pourcentageLivraison && pourcentageLivraison > 0 && pourcentageLivraison < 100 && (
                        <div className="w-full bg-gray-200 rounded-full h-1.5 mt-1">
                          <div
                            className={`h-1.5 rounded-full transition-all duration-300 ${statutAffiche?.toLowerCase() === 'livree' ? 'bg-teal-500' :
                              statutAffiche?.toLowerCase() === 'en_livraison' ? 'bg-purple-500' : 'bg-blue-500'
                              }`}
                            style={{ width: `${pourcentageLivraison}%` }}
                          />
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-slate-400 font-medium">
                    {(() => {
                      const d = order.date_commande || order.date_creation || order.createdAt;
                      const { date, time } = formatDateTimeSplit(d);

                      return (
                        <div className="flex flex-col">
                          <span className="font-semibold text-gray-900 dark:text-slate-100">{date}</span>
                          <span className="text-xs text-gray-500 dark:text-slate-500">{time}</span>
                        </div>
                      );
                    })()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex justify-center">
                      <button
                        onClick={() => onViewDetails && onViewDetails(order)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 text-gray-700 dark:text-slate-200 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-700 hover:border-gray-400 dark:hover:border-slate-500 transition-all duration-200 text-xs font-bold shadow-sm whitespace-nowrap"
                        title="Voir les détails"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                        Détails
                      </button>
                    </div>
                  </td>
                </tr>
              );
            }) : (
              <tr>
                <td colSpan="6" className="px-6 py-12 text-center text-gray-500">
                  {searchTerm || filterStatus !== 'all' ? (
                    <div className="flex flex-col items-center gap-2">
                      <span className="text-3xl">🔍</span>
                      <p className="font-semibold text-gray-400 uppercase tracking-widest text-xs">Aucun résultat trouvé</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-2">
                      <span className="text-3xl">📭</span>
                      <p className="font-semibold text-gray-400 uppercase tracking-widest text-xs">Aucune commande disponible</p>
                    </div>
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile Card View */}
      <div className="md:hidden space-y-4">
        {paginatedOrders.length > 0 ? paginatedOrders.map((order) => {
          const pourcentageLivraison = order.pourcentage_livraison || order.statut_calcule?.pourcentage_livraison;
          const statutAffiche = order.statut_calcule || order.statut;
          const statusConfig = getStatusConfig(statutAffiche, pourcentageLivraison);
          const d = order.date_commande || order.date_creation || order.createdAt;
          const { date, time } = formatDateTimeSplit(d);

          return (
            <div key={order._id} className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-slate-700 space-y-3">
              <div className="flex justify-between items-start">
                <CodeBadge item={order} type="CMD" size="sm" />
                <span className={`px-2 py-0.5 inline-flex items-center text-[10px] font-bold rounded-full border ${statusConfig.color}`}>
                  {statusConfig.label}
                </span>
              </div>

              <div className="space-y-1">
                {order.pointDeVente ? (
                  <>
                    <div className="text-sm font-bold text-gray-900 dark:text-slate-100">{order.pointDeVente.nom}</div>
                    <div className="text-[11px] text-gray-500 dark:text-slate-400">{order.pointDeVente.adresse}</div>
                  </>
                ) : (
                  <>
                    <div className="text-sm font-bold text-indigo-600 dark:text-indigo-400">
                      {order.client?.username || order.adresse_livraison?.prenom ? `${order.adresse_livraison?.prenom} ${order.adresse_livraison?.nom}` : 'Client Particulier'}
                    </div>
                    <div className="text-[11px] text-gray-500 dark:text-slate-400">Client Particulier</div>
                  </>
                )}
              </div>

              <div className="flex justify-between items-center text-[11px] pt-2 border-t border-gray-50 dark:border-slate-700">
                <div className="flex flex-col text-gray-500 dark:text-slate-400">
                  <span className="font-semibold text-gray-700 dark:text-slate-200">{date}</span>
                  <span>{time}</span>
                </div>
                <div className="text-right">
                  <div className="text-gray-500 dark:text-slate-500 font-bold">{order.lignesCommande?.length || 0} articles</div>
                </div>
              </div>

              {pourcentageLivraison && pourcentageLivraison > 0 && pourcentageLivraison < 100 && (
                <div className="w-full bg-gray-100 dark:bg-slate-700 rounded-full h-1">
                  <div
                    className="h-1 rounded-full bg-brand-500"
                    style={{ width: `${pourcentageLivraison}%` }}
                  />
                </div>
              )}

              <button
                onClick={() => onViewDetails && onViewDetails(order)}
                className="w-full py-2 bg-slate-50 dark:bg-slate-700/50 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-bold border border-slate-200 dark:border-slate-600 hover:bg-slate-100 transition-colors"
              >
                Voir détails
              </button>
            </div>
          );
        }) : (
          <div className="py-12 text-center bg-white dark:bg-slate-800 rounded-xl border border-dashed border-gray-200 dark:border-slate-700">
            <p className="text-sm text-gray-500">Aucune commande trouvée</p>
          </div>
        )}
      </div>

      {/* Pagination UI */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-900/30">
          <p className="text-sm text-gray-500 dark:text-slate-400">
            <span className="font-semibold text-gray-700 dark:text-slate-200">{filteredOrders.length}</span> commande(s) au total
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="px-3 py-1.5 text-sm bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-300 disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors shadow-sm"
            >
              ← Préc.
            </button>
            <span className="text-sm font-medium text-gray-700 dark:text-slate-300 px-2">
              {page} / {totalPages}
            </span>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="px-3 py-1.5 text-sm bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-300 disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors shadow-sm"
            >
              Suiv. →
            </button>
          </div>
        </div>
      )}

      {filteredOrders.length > 0 && totalPages <= 1 && (
        <div className="px-6 py-4 bg-gray-50/50 border-t border-gray-100 flex justify-between items-center">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
            {filteredOrders.length} / {orders.length} commandes
          </p>
          <div className="flex gap-1">
            <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
            <div className="w-1.5 h-1.5 rounded-full bg-blue-300" />
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminOrdersTable;