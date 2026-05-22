import React, { useState, useMemo } from 'react';
import {
  FunnelIcon,
  ArrowPathIcon,
  MagnifyingGlassIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  CurrencyDollarIcon,
  CalendarIcon,
  EyeIcon
} from '@heroicons/react/24/outline';
import { useTheme } from '../../contexts/ThemeContext';
import CodeBadge from '../common/CodeBadge';
import DeliveryReceiptModal from './DeliveryReceiptModal';

/**
 * Enhanced Table for PDV delivery history with advanced filtering
 */
const PDVHistoryTable = ({ history, dateStart, dateEnd, onDateChange }) => {
  const { isDark } = useTheme();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPayment, setFilterPayment] = useState('all');
  const [page, setPage] = useState(1);
  const [selectedLivraison, setSelectedLivraison] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const itemsPerPage = 10;

  const filteredHistory = useMemo(() => {
    return history.filter(item => {
      // Search by ID
      const matchesSearch = !searchTerm ||
        (item.numero_livraison?.toString().includes(searchTerm)) ||
        (item._id.toLowerCase().includes(searchTerm.toLowerCase()));

      // Status Filter
      const matchesStatus = filterStatus === 'all' || item.statut === filterStatus;

      // Payment Filter
      const matchesPayment = filterPayment === 'all' || item.statut_paiement === filterPayment;

      // Date Range Filter
      let matchesDate = true;
      if (dateStart || dateEnd) {
        const itemDate = new Date(item.date_creation);
        if (dateStart) {
          const start = new Date(dateStart);
          start.setHours(0, 0, 0, 0);
          if (itemDate < start) matchesDate = false;
        }
        if (dateEnd) {
          const end = new Date(dateEnd);
          end.setHours(23, 59, 59, 999);
          if (itemDate > end) matchesDate = false;
        }
      }

      return matchesSearch && matchesStatus && matchesPayment && matchesDate;
    });
  }, [history, searchTerm, filterStatus, filterPayment, dateStart, dateEnd]);

  // Sort and Paginate
  const sortedHistory = useMemo(() => {
    return [...filteredHistory].sort((a, b) => new Date(b.date_creation) - new Date(a.date_creation));
  }, [filteredHistory]);

  const totalPages = Math.ceil(sortedHistory.length / itemsPerPage);
  const paginatedData = sortedHistory.slice((page - 1) * itemsPerPage, page * itemsPerPage);

  const resetFilters = () => {
    setSearchTerm('');
    setFilterStatus('all');
    setFilterPayment('all');
    onDateChange('', '');
    setPage(1);
  };

  return (
    <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-soft border border-emerald-50 dark:border-slate-700 overflow-hidden">
      {/* Header & Filters */}
      <div className="p-6 border-b border-slate-100 dark:border-slate-700">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <h3 className="text-xl font-black text-slate-900 dark:text-white">Historique des Livraisons</h3>
          <button
            onClick={resetFilters}
            className="text-xs font-bold text-emerald-600 dark:text-emerald-500 hover:text-emerald-700 dark:hover:text-emerald-400 flex items-center gap-1 transition-colors"
          >
            <ArrowPathIcon className="w-4 h-4" /> Réinitialiser les filtres
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {/* Search */}
          <div className="relative group">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <MagnifyingGlassIcon className="w-4 h-4 text-slate-400 dark:text-slate-300 group-focus-within:text-emerald-500 transition-colors" />
            </div>
            <input
              type="text"
              placeholder="Rechercher ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-2xl text-[10px] font-black uppercase tracking-widest dark:text-white focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all placeholder:text-slate-400"
            />
          </div>

          {/* Status Select */}
          <div className="relative group">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <FunnelIcon className="w-4 h-4 text-slate-400 dark:text-slate-300 group-hover:text-emerald-500 transition-colors" />
            </div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-2xl text-[10px] font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none appearance-none cursor-pointer transition-all"
            >
              <option value="all">Tous les statuts</option>
              <option value="LIVREE">Délivré</option>
              <option value="EN_COURS">En cours</option>
              <option value="ECHEC">Échec</option>
              <option value="ANNULEE">Annulé</option>
            </select>
          </div>

          {/* Payment Select */}
          <div className="relative group">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <CurrencyDollarIcon className="w-4 h-4 text-slate-400 dark:text-slate-300 group-hover:text-emerald-500 transition-colors" />
            </div>
            <select
              value={filterPayment}
              onChange={(e) => setFilterPayment(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-2xl text-[10px] font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none appearance-none cursor-pointer transition-all"
            >
              <option value="all">Tous les paiements</option>
              <option value="PAYEE">Payé</option>
              <option value="PARTIELLEMENT_PAYEE">Partiel</option>
              <option value="NON_PAYEE">Non Payé</option>
            </select>
          </div>

          {/* Date Start */}
          <div className="relative group">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <CalendarIcon className="w-4 h-4 text-slate-400 dark:text-slate-300 group-hover:text-emerald-500 transition-colors" />
            </div>
            <div className="absolute -top-2 left-4 px-1.5 bg-white dark:bg-slate-800 text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest z-10">De</div>
            <input
              type="date"
              value={dateStart}
              onChange={(e) => onDateChange(e.target.value, dateEnd)}
              className="w-full pl-11 pr-4 py-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-2xl text-[10px] font-black uppercase tracking-widest text-slate-700 dark:text-white outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all"
              style={{ colorScheme: isDark ? 'dark' : 'light' }}
            />
          </div>

          {/* Date End */}
          <div className="relative group">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <CalendarIcon className="w-4 h-4 text-slate-400 dark:text-slate-300 group-hover:text-emerald-500 transition-colors" />
            </div>
            <div className="absolute -top-2 left-4 px-1.5 bg-white dark:bg-slate-800 text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest z-10">À</div>
            <input
              type="date"
              value={dateEnd}
              onChange={(e) => onDateChange(dateStart, e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-2xl text-[10px] font-black uppercase tracking-widest text-slate-700 dark:text-white outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all"
              style={{ colorScheme: isDark ? 'dark' : 'light' }}
            />
          </div>
        </div>
      </div>

      {/* Table & Mobile Grid */}
      <div className="relative">
        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-700">
            <thead className="bg-slate-50/50 dark:bg-slate-800/50">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">Référence</th>
                <th className="px-6 py-4 text-left text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">Montant</th>
                <th className="px-6 py-4 text-left text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">Livraison</th>
                <th className="px-6 py-4 text-left text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">Paiement</th>
                <th className="px-6 py-4 text-left text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">Date</th>
                <th className="px-6 py-4 text-right text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">Détails</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {paginatedData.map((item) => (
                <tr key={item._id} className="hover:bg-slate-50/80 dark:hover:bg-slate-700/50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <CodeBadge item={item} type="LIV" size="xs" />
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex flex-col">
                      <span className="text-sm font-black text-slate-900 dark:text-white">
                        {item.statut === 'ECHEC' ? '0' : (item.montant_total || 0).toLocaleString()} DT
                      </span>
                      <span className="text-[10px] text-emerald-600 dark:text-emerald-500 font-bold uppercase tracking-tighter">
                        Versé: {item.statut === 'ECHEC' ? '0' : (item.montant_paye || 0).toLocaleString()} DT
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    {getDeliveryBadge(item.statut)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {getPaymentBadge(item.statut_paiement, item.statut)}
                    <span className="ml-2 text-[10px] font-bold text-slate-400 uppercase">
                      {item.statut === 'ECHEC' ? '' : (
                        item.paiements && item.paiements.length > 0
                          ? [...new Set(item.paiements.map(p => p.methode))].join(', ')
                          : (item.statut_paiement === 'NON_PAYEE' ? '---' : (item.methode_paiement || 'Espèces'))
                      )}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-sm font-bold text-slate-700 dark:text-slate-300">
                      {new Date(item.date_creation).toLocaleDateString()}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button
                      onClick={() => {
                        setSelectedLivraison(item);
                        setIsModalOpen(true);
                      }}
                      className="p-2 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 rounded-full transition-all group/btn"
                      title="Voir les détails"
                    >
                      <EyeIcon className="w-5 h-5 transition-transform group-hover/btn:scale-110" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden divide-y divide-slate-50 dark:divide-slate-700 bg-slate-50/30 dark:bg-slate-900/30">
          {paginatedData.map((item) => (
            <div key={item._id} className="p-4 bg-white dark:bg-slate-800 active:bg-slate-50 dark:active:bg-slate-700 transition-colors" onClick={() => {
              setSelectedLivraison(item);
              setIsModalOpen(true);
            }}>
              <div className="flex justify-between items-start mb-3">
                <CodeBadge item={item} type="LIV" size="xs" />
                <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500">
                  {new Date(item.date_creation).toLocaleDateString()}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-3">
                <div className="flex flex-col">
                  <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">Total</span>
                  <span className="text-sm font-black text-slate-900 dark:text-white">
                    {item.statut === 'ECHEC' ? '0' : (item.montant_total || 0).toLocaleString()} DT
                  </span>
                </div>
                <div className="flex flex-col text-right">
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Paiement</span>
                  <div className="flex flex-col items-end gap-1">
                    {getPaymentBadge(item.statut_paiement, item.statut)}
                    {item.statut !== 'ECHEC' && (
                      <>
                        <span className="text-[10px] font-bold text-slate-400 uppercase mt-1">
                          {item.paiements && item.paiements.length > 0
                            ? [...new Set(item.paiements.map(p => p.methode))].join(', ')
                            : (item.statut_paiement === 'NON_PAYEE' ? '---' : (item.methode_paiement || 'Espèces'))
                          }
                        </span>
                        <span className="text-[10px] font-bold text-emerald-600 mt-0.5">
                          Versé: {(item.montant_paye || 0).toLocaleString()} DT
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-50 dark:border-slate-700">
                {getDeliveryBadge(item.statut)}
                <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase">
                  <EyeIcon className="w-4 h-4" />
                  Détails
                </div>
              </div>
            </div>
          ))}
        </div>

        {paginatedData.length === 0 && (
          <div className="px-6 py-20 text-center bg-white dark:bg-slate-800">
            <div className="flex flex-col items-center gap-3">
              <FunnelIcon className="w-12 h-12 text-slate-200 dark:text-slate-700" />
              <p className="text-slate-400 dark:text-slate-500 font-bold">Aucune livraison ne correspond à ces filtres</p>
            </div>
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="px-6 py-4 bg-slate-50/50 dark:bg-slate-800/50 flex items-center justify-between border-t border-slate-100 dark:border-slate-700">
          <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
            Page {page} sur {totalPages} ({sortedHistory.length} livraisons)
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-3 py-1 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs font-bold dark:text-white disabled:opacity-50 hover:bg-slate-50 dark:hover:bg-slate-600 transition-colors"
            >
              Précédent
            </button>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="px-3 py-1 bg-emerald-600 text-white rounded-lg text-xs font-bold disabled:opacity-50 hover:bg-emerald-700 transition-colors"
            >
              Suivant
            </button>
          </div>
        </div>
      )}

      {/* Delivery Receipt Modal */}
      <DeliveryReceiptModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        livraison={selectedLivraison}
      />
    </div>
  );
};

const getDeliveryBadge = (status) => {
  const configs = {
    LIVREE: { 
      icon: <CheckCircleIcon className="w-3.5 h-3.5" />, 
      text: 'Livrée', 
      color: 'text-emerald-700 bg-emerald-50 dark:bg-emerald-900/30 dark:text-emerald-400 border-emerald-100 dark:border-emerald-800/50' 
    },
    ECHEC: { 
      icon: <XCircleIcon className="w-3.5 h-3.5" />, 
      text: 'Échec', 
      color: 'text-rose-700 bg-rose-50 dark:bg-rose-900/30 dark:text-rose-400 border-rose-100 dark:border-rose-800/50' 
    },
    EN_COURS: { 
      icon: <ClockIcon className="w-3.5 h-3.5 animate-pulse" />, 
      text: 'En cours', 
      color: 'text-blue-700 bg-blue-50 dark:bg-blue-900/30 dark:text-blue-400 border-blue-100 dark:border-blue-800/50' 
    },
    ANNULEE: { 
      icon: <XCircleIcon className="w-3.5 h-3.5" />, 
      text: 'Annulée', 
      color: 'text-slate-500 bg-slate-50 dark:bg-slate-900/30 dark:text-slate-400 border-slate-100 dark:border-slate-800/50' 
    }
  };
  const config = configs[status] || configs.EN_COURS;
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest border shadow-sm transition-colors ${config.color}`}>
      {config.icon}
      {config.text}
    </span>
  );
};

const getPaymentBadge = (status, deliveryStatus) => {
  if (deliveryStatus === 'ECHEC') {
    return (
      <span className="px-3 py-1 rounded-lg text-[10px] font-black uppercase border text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700 shadow-sm transition-colors">
        Échec Livraison
      </span>
    );
  }
  const configs = {
    PAYEE: { text: 'Payée', color: 'text-emerald-700 bg-emerald-50 dark:bg-emerald-900/30 dark:text-emerald-400 border-emerald-100 dark:border-emerald-800/50' },
    PARTIELLEMENT_PAYEE: { text: 'Partiel', color: 'text-blue-700 bg-blue-50 dark:bg-blue-900/30 dark:text-blue-400 border-blue-100 dark:border-blue-800/50' },
    NON_PAYEE: { text: 'Non Payée', color: 'text-rose-700 bg-rose-50 dark:bg-rose-900/30 dark:text-rose-400 border-rose-100 dark:border-rose-800/50' }
  };
  const config = configs[status] || configs.NON_PAYEE;
  return (
    <span className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase border shadow-sm transition-colors ${config.color}`}>
      {config.text}
    </span>
  );
};

export default PDVHistoryTable;
