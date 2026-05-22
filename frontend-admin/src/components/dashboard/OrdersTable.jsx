import { useState, useMemo, memo } from 'react';
import SearchBar from '../common/SearchBar';
import FilterModal from '../common/FilterModal';
import { formatDateTimeSplit } from '../../utils/dateUtils';
import CodeBadge from '../common/CodeBadge';
import SmartSearch from '../common/SmartSearch';
import { getCommandeCode, getFormattedCommandeCode } from '../../utils/codeUtils';

const OrdersTable = ({ orders, pointsDeVente = [], onPrepare, onCancel, onViewDetails, onCreateDelivery, onEdit }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [sortOrder, setSortOrder] = useState('desc'); // 'desc' = plus récent en premier, 'asc' = plus ancien en premier

  const [filterStatus, setFilterStatus] = useState('all');
  const [filterDateDebut, setFilterDateDebut] = useState('');
  const [filterDateFin, setFilterDateFin] = useState('');
  const [filterProduct, setFilterProduct] = useState('');
  const [filterPdv, setFilterPdv] = useState('all');
  const [filterOrigin, setFilterOrigin] = useState('all');

  const [tempFilterStatus, setTempFilterStatus] = useState('all');
  const [tempFilterDateDebut, setTempFilterDateDebut] = useState('');
  const [tempFilterDateFin, setTempFilterDateFin] = useState('');
  const [tempFilterProduct, setTempFilterProduct] = useState('');
  const [tempFilterPdv, setTempFilterPdv] = useState('all');
  const [tempFilterOrigin, setTempFilterOrigin] = useState('all');

  const [page, setPage] = useState(1);
  const [isTableView, setIsTableView] = useState(() => {
    const saved = localStorage.getItem('orders_view_mode');
    return saved !== null ? JSON.parse(saved) : true;
  });

  const handleSetView = (view) => {
    setIsTableView(view);
    localStorage.setItem('orders_view_mode', JSON.stringify(view));
  };
  const itemsPerPage = 20;

  const hasActiveFilters = filterStatus !== 'all' || filterDateDebut || filterDateFin || filterProduct || filterPdv !== 'all' || filterOrigin !== 'all';

  // Préparer les options pour le SmartSearch
  const smartSearchOptions = useMemo(() => {
    return (pointsDeVente || []).map(pdv => ({
      ...pdv,
      displayValue: `${pdv.nom}${pdv.adresse ? ` - ${pdv.adresse}` : ''}`
    }));
  }, [pointsDeVente]);

  const handleOpenFilter = () => {
    setTempFilterStatus(filterStatus);
    setTempFilterDateDebut(filterDateDebut);
    setTempFilterDateFin(filterDateFin);
    setTempFilterProduct(filterProduct);
    setTempFilterPdv(filterPdv);
    setTempFilterOrigin(filterOrigin);
    setShowFilterModal(true);
  };

  const handleApplyFilters = () => {
    setFilterStatus(tempFilterStatus);
    setFilterDateDebut(tempFilterDateDebut);
    setFilterDateFin(tempFilterDateFin);
    setFilterProduct(tempFilterProduct);
    setFilterPdv(tempFilterPdv);
    setFilterOrigin(tempFilterOrigin);
    setPage(1); // Reset to page 1 on filter apply
    setShowFilterModal(false);
  };

  const handleResetFilters = () => {
    setTempFilterStatus('all');
    setTempFilterDateDebut('');
    setTempFilterDateFin('');
    setTempFilterProduct('');
    setTempFilterPdv('all');
    setTempFilterOrigin('all');
  };

  const handleClearAllFilters = () => {
    setSearchTerm('');
    setFilterStatus('all');
    setFilterDateDebut('');
    setFilterDateFin('');
    setFilterProduct('');
    setFilterPdv('all');
    setFilterOrigin('all');
    setPage(1); // Reset to page 1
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
        order.adresse_livraison?.nom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.adresse_livraison?.prenom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.client?.nom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.client?.username?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.lignesCommande?.some(ligne =>
          ligne.produit?.nom?.toLowerCase().includes(searchTerm.toLowerCase())
        );

      const matchesProduct = !filterProduct || order.lignesCommande?.some(ligne =>
        ligne.produit?.nom?.toLowerCase().includes(filterProduct.toLowerCase())
      );

      const matchesStatus = filterStatus === 'all' || order.statut?.toLowerCase() === filterStatus;
      const matchesPdv = filterPdv === 'all' || order.pointDeVente?._id === filterPdv;
      
      const isMarketplace = !order.pointDeVente;
      const matchesOrigin = filterOrigin === 'all' || 
                           (filterOrigin === 'marketplace' && isMarketplace) || 
                           (filterOrigin === 'point_vente' && !isMarketplace);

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

      return matchesSearch && matchesStatus && matchesDate && matchesProduct && matchesPdv && matchesOrigin;
    });

    return filtered.sort((a, b) => {
      // Tri par date de création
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
  }, [orders, searchTerm, filterStatus, filterDateDebut, filterDateFin, filterProduct, filterPdv, filterOrigin, sortOrder]);

  // Pagination logic
  const totalPages = Math.ceil(filteredOrders.length / itemsPerPage);
  const paginatedOrders = useMemo(() => {
    const start = (page - 1) * itemsPerPage;
    return filteredOrders.slice(start, start + itemsPerPage);
  }, [filteredOrders, page]);

  const getStatusConfig = (status, pourcentage = null) => {
    const statusLower = status?.toLowerCase();
    const configs = {
      'en_attente': { label: 'En attente', color: 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/50', icon: '⏱' },
      'en_cours': { label: 'En cours', color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800/50', icon: '⟳' },
      'preparee': { label: 'Préparée', color: 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 border-green-200 dark:border-green-800/50', icon: '✓' },
      'en_livraison': { label: 'En livraison', color: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800/50', icon: '🚚' },
      'livree': { label: 'Livrée', color: 'bg-blue-600 dark:bg-blue-500 text-white border-blue-700 dark:border-blue-400', icon: '✓✓' },
      'annulee': { label: 'Annulée', color: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800/50', icon: '✕' },
      'confirmee': { label: 'Confirmée', color: 'bg-emerald-600 dark:bg-emerald-500 text-white border-emerald-700 dark:border-emerald-400', icon: '🌟' },
      'echec': { label: 'Échec', color: 'bg-red-600 dark:bg-red-500 text-white border-red-700 dark:border-red-400', icon: '⚠️' }
    };

    const config = configs[statusLower] || configs['en_attente'];

    // Ajouter le pourcentage au label si disponible et > 0
    if (pourcentage && pourcentage > 0 && pourcentage < 100) {
      config.label = `${config.label} (${pourcentage}%)`;
    }

    return config;
  };

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm dark:shadow-soft-dark border border-gray-200 dark:border-slate-700 transition-colors">
      <div className="p-6 border-b border-gray-200 dark:border-slate-700">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <SearchBar
              value={searchTerm}
              onChange={(val) => { setSearchTerm(val); setPage(1); }}
              placeholder="Rechercher par code, point de vente ou produit..."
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
              ? 'bg-blue-500 text-white hover:bg-blue-600 shadow-sm shadow-blue-500/20'
              : 'bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-600 border border-transparent dark:border-slate-600'
              }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
            </svg>
            Filtres
            {hasActiveFilters && (
              <span className="ml-1 px-2 py-0.5 text-xs bg-white text-blue-600 rounded-full font-semibold">
                {[filterStatus !== 'all', filterDateDebut, filterDateFin, filterProduct, filterPdv !== 'all', filterOrigin !== 'all'].filter(Boolean).length}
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
        title="Filtrer les commandes"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">Statut</label>
            <select
              value={tempFilterStatus}
              onChange={(e) => setTempFilterStatus(e.target.value)}
              className="w-full px-3 py-2 bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-slate-900 dark:text-slate-100"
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
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">Origine</label>
            <select
              value={tempFilterOrigin}
              onChange={(e) => setTempFilterOrigin(e.target.value)}
              className="w-full px-3 py-2 bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-slate-900 dark:text-slate-100"
            >
              <option value="all">Toutes les origines</option>
              <option value="marketplace">Client Particulier</option>
              <option value="point_vente">Point de Vente (Responsable)</option>
            </select>
          </div>

          {pointsDeVente && pointsDeVente.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">Point de Vente</label>
              <SmartSearch
                value={tempFilterPdv === 'all' ? '' : tempFilterPdv}
                onChange={(val) => setTempFilterPdv(val || 'all')}
                options={smartSearchOptions}
                displayField="displayValue"
                placeholder="Rechercher un point de vente par nom ou adresse..."
                allowCreate={false}
                className="text-sm"
              />
              {tempFilterPdv !== 'all' && (
                <button 
                  onClick={() => setTempFilterPdv('all')}
                  className="mt-1 text-[10px] text-blue-600 dark:text-blue-400 hover:underline font-bold uppercase tracking-wider"
                >
                  Afficher tous les points de vente
                </button>
              )}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">Date début</label>
            <input
              type="date"
              value={tempFilterDateDebut}
              onChange={(e) => setTempFilterDateDebut(e.target.value)}
              max={tempFilterDateFin || undefined}
              className="w-full px-3 py-2 bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">Date fin</label>
            <input
              type="date"
              value={tempFilterDateFin}
              onChange={(e) => setTempFilterDateFin(e.target.value)}
              min={tempFilterDateDebut || undefined}
              className="w-full px-3 py-2 bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-slate-900 dark:text-slate-100"
            />
          </div>


        </div>
      </FilterModal>

      {/* Unified View for Mobile and Desktop */}
      <div className="block md:hidden">
        {/* Mobile Card List View (Always on mobile, optional on desktop if !isTableView) */}
        <div className="p-4 space-y-4">
        {paginatedOrders.length > 0 ? paginatedOrders.map((order) => {
          const statutLower = order.statut?.toLowerCase();
          const pourcentageLivraison = (statutLower === 'en_attente' || statutLower === 'preparee') ? 0 : (order.pourcentage_livraison || order.statut_calcule?.pourcentage_livraison);
          const statutAffiche = order.statut_calcule || order.statut;
          const statusConfig = getStatusConfig(statutAffiche, pourcentageLivraison);
          const { date, time } = formatDateTimeSplit(order.date_commande || order.date_creation || order.createdAt);

          return (
            <div key={`mobile-${order._id}`} className="dashboard-card p-5 space-y-4">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <CodeBadge item={order} type="CMD" size="sm" />
                  <div className="text-base font-bold text-slate-900 dark:text-white leading-tight mt-2">
                    {order.pointDeVente?.nom || (order.adresse_livraison ? `${order.adresse_livraison.prenom} ${order.adresse_livraison.nom}` : 'Client Particulier')}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium line-clamp-1 mt-0.5">
                    {order.adresse_livraison?.rue || order.pointDeVente?.adresse || 'Sans adresse'}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    {date} à {time}
                  </div>
                </div>
                <span className={`px-3 py-1 inline-flex items-center text-[10px] leading-5 font-bold rounded-full border shadow-sm ${statusConfig.color}`}>
                  {statusConfig.icon}
                </span>
              </div>

              <div className="flex items-center justify-between py-3 border-y border-slate-100 dark:border-slate-700/50">
                <div className="text-sm font-semibold text-slate-600 dark:text-slate-400">
                  {order.lignesCommande?.length || 0} article(s)
                </div>
                {pourcentageLivraison > 0 && pourcentageLivraison < 100 && (
                  <div className="flex flex-col items-end gap-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{pourcentageLivraison}% Livré</span>
                    <div className="w-24 bg-slate-100 dark:bg-slate-700 rounded-full h-1.5 overflow-hidden">
                      <div className="bg-brand-500 h-full transition-all duration-500" style={{ width: `${pourcentageLivraison}%` }} />
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  onClick={() => onViewDetails(order)}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-50 dark:bg-slate-700/50 text-slate-700 dark:text-slate-200 rounded-xl font-bold text-xs border border-slate-200 dark:border-slate-700 transition-all active:scale-95"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                  Détails
                </button>
                
                {order.statut?.toLowerCase() === 'en_attente' && (
                  <button
                    onClick={() => onPrepare(order._id)}
                    className="flex items-center justify-center gap-2 px-4 py-2.5 bg-brand-600 text-white rounded-xl font-bold text-xs shadow-sm shadow-brand-500/20 transition-all active:scale-95"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                    </svg>
                    Préparer
                  </button>
                )}

                {(() => {
                  const qteRestante = order.lignesCommande?.reduce((total, ligne) => {
                    const r = ligne.quantite_restante !== undefined ? ligne.quantite_restante : ligne.quantite;
                    return total + r;
                  }, 0) || 0;
                  const shouldShow = (
                    (order.statut?.toLowerCase() === 'preparee' || order.statut?.toLowerCase() === 'en_cours') &&
                    qteRestante > 0 &&
                    order.statut?.toLowerCase() !== 'livree' &&
                    order.statut?.toLowerCase() !== 'annulee'
                  );
                  if (!shouldShow) return null;
                  return (
                    <button
                      onClick={() => onCreateDelivery(order)}
                      className="flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 text-white rounded-xl font-bold text-xs shadow-sm shadow-emerald-500/20 transition-all active:scale-95"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                      </svg>
                      Livrer
                    </button>
                  );
                })()}
              </div>
            </div>
          );
        }) : (
          <div className="dashboard-card p-12 text-center">
             <span className="text-4xl mb-4 block">🔍</span>
             <p className="text-slate-500 font-bold uppercase tracking-widest text-xs">Aucune commande</p>
          </div>
        )}
        </div>
      </div>

      {/* Desktop View (Conditional Cards or Table) */}
      <div className={`hidden md:block ${!isTableView ? 'p-6 grid grid-cols-1 xl:grid-cols-2 gap-6' : ''}`}>
        {!isTableView ? (
          /* Cards on Desktop (2 columns) */
          paginatedOrders.map((order) => {
            const statutLower = order.statut?.toLowerCase();
            const pourcentageLivraison = (statutLower === 'en_attente' || statutLower === 'preparee') ? 0 : (order.pourcentage_livraison || order.statut_calcule?.pourcentage_livraison);
            const statutAffiche = order.statut_calcule || order.statut;
            const statusConfig = getStatusConfig(statutAffiche, pourcentageLivraison);
            const { date, time } = formatDateTimeSplit(order.date_commande || order.date_creation || order.createdAt);

            return (
              <div key={`desktop-card-${order._id}`} className="dashboard-card p-6 space-y-4 hover:shadow-xl transition-all duration-300 border-l-4 border-l-blue-500">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <CodeBadge item={order} type="CMD" size="sm" />
                      <span className="text-xs text-slate-400 font-medium">| {date} à {time}</span>
                    </div>
                    <div className="text-lg font-bold text-slate-900 dark:text-white leading-tight">
                      {order.pointDeVente?.nom || (order.adresse_livraison ? `${order.adresse_livraison.prenom} ${order.adresse_livraison.nom}` : 'Client Particulier')}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium line-clamp-1 mt-1">
                      {order.adresse_livraison?.rue || order.pointDeVente?.adresse || 'Sans adresse'}
                    </div>
                  </div>
                  <span className={`px-4 py-1.5 inline-flex items-center text-xs leading-5 font-black rounded-full border shadow-sm ${statusConfig.color}`}>
                    <span className="mr-2">{statusConfig.icon}</span>
                    <span className="uppercase tracking-widest">{statusConfig.label}</span>
                  </span>
                </div>

                <div className="flex items-center justify-between py-4 border-y border-slate-100 dark:border-slate-700/50">
                  <div className="flex flex-col">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Articles</span>
                    <span className="text-sm font-bold text-slate-700 dark:text-slate-300">
                      {order.lignesCommande?.length || 0} référence(s)
                    </span>
                  </div>
                  {pourcentageLivraison > 0 && pourcentageLivraison < 100 && (
                    <div className="flex flex-col items-end gap-1.5">
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{pourcentageLivraison}% Livré</span>
                      <div className="w-32 bg-slate-100 dark:bg-slate-700 rounded-full h-2 overflow-hidden shadow-inner">
                        <div className="bg-gradient-to-r from-blue-500 to-indigo-600 h-full transition-all duration-700 ease-out" style={{ width: `${pourcentageLivraison}%` }} />
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => onViewDetails(order)}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-50 dark:bg-slate-700/50 text-slate-700 dark:text-slate-200 rounded-xl font-bold text-xs border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 transition-all active:scale-95"
                  >
                    Détails
                  </button>
                  
                  {order.statut?.toLowerCase() === 'en_attente' && (
                    <button
                      onClick={() => onPrepare(order._id)}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-xl font-bold text-xs shadow-lg shadow-blue-500/20 hover:bg-blue-700 transition-all active:scale-95"
                    >
                      Préparer
                    </button>
                  )}

                  {(() => {
                    const qteRestante = order.lignesCommande?.reduce((total, ligne) => {
                      const r = ligne.quantite_restante !== undefined ? ligne.quantite_restante : ligne.quantite;
                      return total + r;
                    }, 0) || 0;
                    const shouldShow = (
                      (order.statut?.toLowerCase() === 'preparee' || order.statut?.toLowerCase() === 'en_cours') &&
                      qteRestante > 0 &&
                      order.statut?.toLowerCase() !== 'livree' &&
                      order.statut?.toLowerCase() !== 'annulee'
                    );
                    if (!shouldShow) return null;
                    return (
                      <button
                        onClick={() => onCreateDelivery(order)}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 text-white rounded-xl font-bold text-xs shadow-lg shadow-emerald-500/20 hover:bg-emerald-700 transition-all active:scale-95"
                      >
                        Livrer
                      </button>
                    );
                  })()}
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
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">
                Commande
              </th>
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider max-w-[180px]">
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
              <th className="px-6 py-3 text-center text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider min-w-[320px]">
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
                    <div className="flex items-center gap-2">
                      <div>
                        <CodeBadge item={order} type="CMD" size="xs" />
                      </div>
                      {order.mode_paiement === 'CARTE' && (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold bg-purple-50 text-purple-600 border border-purple-100 uppercase tracking-tighter" title="Payé par Carte (Stripe)">
                          💳 Carte
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-4 max-w-[180px]">
                    {order.pointDeVente ? (
                      <>
                        <div className="text-sm font-bold text-gray-900 dark:text-slate-100 leading-tight truncate" title={order.pointDeVente.nom}>
                          {order.pointDeVente.nom}
                        </div>
                        <div className="text-[11px] text-gray-500 dark:text-slate-400 font-medium truncate" title={order.adresse_livraison?.rue || order.pointDeVente.adresse}>
                          {order.adresse_livraison?.rue || order.pointDeVente.adresse || 'Sans adresse'}
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="text-sm font-bold text-indigo-600 dark:text-indigo-400 leading-tight truncate">
                          {order.client?.username || (order.adresse_livraison?.prenom ? `${order.adresse_livraison?.prenom} ${order.adresse_livraison?.nom}` : 'Client Particulier')}
                        </div>
                        <div className="text-[11px] text-gray-500 dark:text-slate-400 font-medium truncate">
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
                    <div className="flex flex-col gap-1 items-start">
                      <span className={`px-3 py-1 inline-flex items-center text-[10px] leading-5 font-bold rounded-full border shadow-sm ${statusConfig.color}`}>
                        <span className="mr-1.5 opacity-80">{statusConfig.icon}</span>
                        <span className="uppercase tracking-widest">{statusConfig.label}</span>
                      </span>

                      {/* Barre de progression si pourcentage disponible */}
                      {pourcentageLivraison && pourcentageLivraison > 0 && pourcentageLivraison < 100 && (
                        <div className="w-full max-w-[100px] bg-gray-200 dark:bg-slate-700 rounded-full h-1.5 mt-1 overflow-hidden">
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
                        <div className="flex flex-col gap-1">
                          <div className="flex flex-col">
                            <span className="font-semibold text-gray-900 dark:text-slate-100">{date}</span>
                            <span className="text-xs text-gray-500 dark:text-slate-500">{time}</span>
                          </div>
                        </div>
                      );
                    })()}
                  </td>
                  <td className="px-4 py-4 text-center text-sm font-medium">
                    <div className="flex flex-wrap justify-center gap-2">
                      {/* Bouton Détails - toujours en premier à gauche */}
                      <button
                        onClick={() => onViewDetails(order)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 text-gray-700 dark:text-slate-300 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-600 hover:border-gray-400 dark:hover:border-slate-500 transition-all duration-200 text-xs font-bold shadow-sm whitespace-nowrap min-w-[130px]"
                        title="Détails"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                        Détails
                      </button>

                      {/* Bouton Créer livraison - seulement si statut PREPAREE ou EN_COURS avec quantité restante > 0 */}
                      {(() => {
                        // Calculer la quantité totale restante
                        const quantiteTotaleRestante = order.lignesCommande?.reduce((total, ligne) => {
                          const qteRestante = ligne.quantite_restante !== undefined ? ligne.quantite_restante : ligne.quantite;
                          return total + qteRestante;
                        }, 0) || 0;

                        // Afficher le bouton seulement si:
                        // 1. Statut est PREPAREE OU EN_COURS
                        // 2. Il reste des quantités à livrer (quantiteTotaleRestante > 0)
                        // 3. Statut n'est pas LIVREE ou ANNULEE
                        const shouldShowButton = (
                          (order.statut?.toLowerCase() === 'preparee' || order.statut?.toLowerCase() === 'en_cours') &&
                          quantiteTotaleRestante > 0 &&
                          order.statut?.toLowerCase() !== 'livree' &&
                          order.statut?.toLowerCase() !== 'annulee'
                        );

                        if (!shouldShowButton) return null;

                        return (
                          <button
                            onClick={() => onCreateDelivery(order)}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-700 border border-green-300 dark:border-green-800 text-green-700 dark:text-green-400 rounded-lg hover:bg-green-50 dark:hover:bg-green-900/20 hover:border-green-400 dark:hover:border-green-700 transition-all duration-200 text-xs font-bold shadow-sm whitespace-nowrap min-w-[130px]"
                            title={order.statut?.toLowerCase() === 'preparee' ? "Créer livraison" : "Créer autre livraison"}
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                            </svg>
                            {order.statut?.toLowerCase() === 'preparee' ? "Créer livraison" : "Autre livraison"}
                          </button>
                        );
                      })()}

                      {order.statut?.toLowerCase() !== 'preparee' &&
                        order.statut?.toLowerCase() !== 'annulee' &&
                        order.statut?.toLowerCase() !== 'en_livraison' &&
                        order.statut?.toLowerCase() !== 'echec' &&
                        order.statut?.toLowerCase() !== 'confirmee' &&
                        order.statut?.toLowerCase() !== 'livree' && (
                          <button
                            onClick={() => onEdit(order)}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-700 border border-amber-300 dark:border-amber-800 text-amber-700 dark:text-amber-400 rounded-lg hover:bg-amber-50 dark:hover:bg-amber-900/20 hover:border-amber-400 dark:hover:border-amber-700 transition-all duration-200 text-xs font-bold shadow-sm whitespace-nowrap min-w-[130px]"
                            title="Modifier la commande"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                            Modifier
                          </button>
                        )}

                      {order.statut?.toLowerCase() !== 'preparee' &&
                        order.statut?.toLowerCase() !== 'annulee' &&
                        order.statut?.toLowerCase() !== 'en_livraison' &&
                        order.statut?.toLowerCase() !== 'echec' &&
                        order.statut?.toLowerCase() !== 'confirmee' &&
                        order.statut?.toLowerCase() !== 'livree' && (
                          <>
                            <button
                              onClick={() => onPrepare(order._id)}
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-700 border border-blue-300 dark:border-blue-800 text-blue-700 dark:text-blue-400 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:border-blue-400 dark:hover:border-blue-700 transition-all duration-200 text-xs font-bold shadow-sm whitespace-nowrap min-w-[130px]"
                              title="Préparer"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                              </svg>
                              Préparer
                            </button>
                          </>
                        )}

                      {/* Bouton Annuler pour EN_ATTENTE, PREPAREE et EN_LIVRAISON */}
                      {(order.statut?.toLowerCase() === 'en_attente' ||
                        order.statut?.toLowerCase() === 'preparee' ||
                        order.statut?.toLowerCase() === 'en_livraison') && 
                        order.statut?.toLowerCase() !== 'echec' &&
                        order.statut?.toLowerCase() !== 'confirmee' && (
                          <button
                            onClick={() => onCancel(order._id)}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 border border-red-300 dark:border-red-800 text-red-700 dark:text-red-400 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 hover:border-red-400 dark:hover:border-red-700 transition-all duration-200 text-xs font-bold whitespace-nowrap min-w-[130px]"
                            title="Annuler"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                            Annuler
                          </button>
                        )}
                    </div>
                  </td>
                </tr>
              );
            }) : (
              <tr>
                <td colSpan="6" className="px-6 py-12 text-center text-gray-500 dark:text-slate-400 bg-white dark:bg-slate-800 transition-colors">
                  {searchTerm || filterStatus !== 'all' ? (
                    <div className="flex flex-col items-center gap-2">
                      <span className="text-3xl">🔍</span>
                      <p className="font-semibold text-gray-400 dark:text-slate-500 uppercase tracking-widest text-[10px]">Aucun résultat trouvé</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-2">
                      <span className="text-3xl">📭</span>
                      <p className="font-semibold text-gray-400 dark:text-slate-500 uppercase tracking-widest text-[10px]">Aucune commande disponible</p>
                    </div>
                  )}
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
            <span className="font-semibold text-gray-700 dark:text-slate-200">{filteredOrders.length}</span> commande(s) au total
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

      {filteredOrders.length > 0 && totalPages <= 1 && (
        <div className="px-6 py-4 bg-gray-50/50 dark:bg-slate-900/30 border-t border-gray-100 dark:border-slate-700 flex justify-between items-center transition-colors">
          <p className="text-[10px] font-bold text-gray-400 dark:text-slate-500 uppercase tracking-widest">
            {filteredOrders.length} / {orders.length} commandes
          </p>
          <div className="flex gap-1">
            <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
            <div className="w-1.5 h-1.5 rounded-full bg-blue-300 dark:bg-slate-600" />
          </div>
        </div>
      )}
    </div>
  );
};

export default memo(OrdersTable);
