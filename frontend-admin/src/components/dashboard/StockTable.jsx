import React, { useState } from 'react';
import SearchBar from '../common/SearchBar';
import { formatIdBadge } from '../../utils/idFormatter';
import ProductCodeBadge from '../common/ProductCodeBadge';

const StockTable = ({ stocks, onEdit, onDelete }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  const [isTableView, setIsTableView] = useState(true);

  const filteredStocks = stocks.filter(stock =>
    stock.produit?.nom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    stock.entrepot?.nom?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const sortedStocks = [...filteredStocks].sort((a, b) => {
    if (!sortConfig.key) return 0;

    let aValue = a[sortConfig.key];
    let bValue = b[sortConfig.key];

    if (sortConfig.key === 'produit') {
      aValue = a.produit?.nom || '';
      bValue = b.produit?.nom || '';
    }

    if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
    if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
    return 0;
  });

  const handleSort = (key) => {
    setSortConfig({
      key,
      direction: sortConfig.key === key && sortConfig.direction === 'asc' ? 'desc' : 'asc'
    });
  };

  const getStockStatus = (quantite) => {
    if (quantite === 0) return { label: 'Rupture', color: 'bg-red-100 text-red-700' };
    if (quantite < 10) return { label: 'Faible', color: 'bg-amber-100 text-amber-700' };
    return { label: 'Optimal', color: 'bg-green-100 text-green-700' };
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200">
      <div className="p-6 border-b border-gray-200">
        <div className="flex flex-col sm:flex-row gap-4 items-center">
          <div className="flex-1 w-full">
            <SearchBar
              value={searchTerm}
              onChange={setSearchTerm}
              placeholder="Rechercher par produit ou entrepôt..."
            />
          </div>

          {/* View Toggle - Hidden on Mobile */}
          <div className="hidden md:flex bg-gray-100 dark:bg-slate-700 rounded-lg p-1 border border-transparent dark:border-slate-600">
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

      {/* Unified View for Mobile and Desktop */}
      <div className={`md:hidden ${!isTableView ? 'block' : 'hidden'}`}>
        {/* Mobile Card List View (Always on mobile, optional on desktop if !isTableView) */}
        <div className="p-4 space-y-4">
          {sortedStocks.length > 0 ? sortedStocks.map((stock) => {
            const status = getStockStatus(stock.quantite);
            const totalValue = (stock.quantite * stock.prix_unitaire || 0).toFixed(2);

            return (
              <div key={`mobile-${stock._id}`} className="dashboard-card p-5 space-y-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 flex-shrink-0 bg-brand-50 dark:bg-brand-900 rounded-xl flex items-center justify-center border border-brand-100 dark:border-brand-800">
                      <span className="text-brand-600 dark:text-brand-400 font-bold text-lg">
                        {stock.produit?.nom?.charAt(0) || '?'}
                      </span>
                    </div>
                    <div className="space-y-0.5">
                      <div className="text-base font-bold text-slate-900 dark:text-white truncate max-w-[150px]">
                        {stock.produit?.nom || 'N/A'}
                      </div>
                      <ProductCodeBadge produit={stock.produit} size="xs" />
                    </div>
                  </div>
                  <span className={`px-3 py-1 inline-flex text-[10px] leading-5 font-bold rounded-full border shadow-sm ${status.color}`}>
                    {status.label}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 py-3 border-y border-slate-100 dark:border-slate-700/50">
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Entrepôt</p>
                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 truncate">
                      {stock.entrepot?.nom || 'N/A'}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Quantité</p>
                    <p className="text-lg font-black text-slate-900 dark:text-white">
                      {stock.quantite}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Valeur Totale</p>
                    <p className="text-sm font-bold text-brand-600 dark:text-brand-400">
                      {totalValue} DT
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => onEdit(stock)}
                      className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                      title="Modifier"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                    </button>
                    <button
                      onClick={() => onDelete(stock._id)}
                      className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                      title="Supprimer"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            );
          }) : (
            <div className="dashboard-card p-12 text-center">
              <span className="text-4xl mb-4 block">📦</span>
              <p className="text-slate-500 font-bold uppercase tracking-widest text-xs">Aucun stock</p>
            </div>
          )}
        </div>
      </div>

      {/* Desktop View (Conditional Cards or Table) */}
      <div className={`hidden md:block ${!isTableView ? 'p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6' : ''}`}>
        {!isTableView ? (
          /* Cards on Desktop (3 columns) */
          sortedStocks.map((stock) => {
            const status = getStockStatus(stock.quantite);
            const totalValue = (stock.quantite * stock.prix_unitaire || 0).toFixed(2);

            return (
              <div key={`desktop-card-${stock._id}`} className="dashboard-card p-6 space-y-4 hover:shadow-xl transition-all duration-300 group">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-4">
                    <div className="h-14 w-14 flex-shrink-0 bg-brand-50 dark:bg-brand-900 rounded-2xl flex items-center justify-center border border-brand-100 dark:border-brand-800 group-hover:scale-110 transition-transform">
                      <span className="text-brand-600 dark:text-brand-400 font-black text-xl">
                        {stock.produit?.nom?.charAt(0) || '?'}
                      </span>
                    </div>
                    <div>
                      <div className="text-lg font-bold text-slate-900 dark:text-white leading-tight">
                        {stock.produit?.nom || 'N/A'}
                      </div>
                      <ProductCodeBadge produit={stock.produit} size="sm" />
                    </div>
                  </div>
                  <span className={`px-4 py-1.5 inline-flex text-xs font-black rounded-full border shadow-sm ${status.color}`}>
                    {status.label}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-6 py-4 border-y border-slate-100 dark:border-slate-700/50">
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Entrepôt</p>
                    <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                      {stock.entrepot?.nom || 'N/A'}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Quantité</p>
                    <p className="text-2xl font-black text-slate-900 dark:text-white">
                      {stock.quantite}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <div className="flex flex-col">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Valeur Totale</p>
                    <p className="text-lg font-black text-emerald-600 dark:text-emerald-400">
                      {totalValue} <span className="text-xs font-bold text-slate-400">DT</span>
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => onEdit(stock)}
                      className="p-2.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-xl hover:bg-blue-100 transition-all active:scale-90"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                    </button>
                    <button
                      onClick={() => onDelete(stock._id)}
                      className="p-2.5 bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 rounded-xl hover:bg-rose-100 transition-all active:scale-90"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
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
                  <th
                    onClick={() => handleSort('produit')}
                    className="px-6 py-3 text-left text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <div className="flex items-center space-x-1">
                      <span>Produit</span>
                      <svg className="w-4 h-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
                      </svg>
                    </div>
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">
                    Entrepôt
                  </th>
                  <th
                    onClick={() => handleSort('quantite')}
                    className="px-6 py-3 text-left text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <div className="flex items-center space-x-1">
                      <span>Quantité</span>
                      <svg className="w-4 h-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
                      </svg>
                    </div>
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">
                    Prix Unitaire
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">
                    Valeur Totale
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">
                    Statut
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-slate-800 divide-y divide-gray-200 dark:divide-slate-700">
                {sortedStocks.length > 0 ? sortedStocks.map((stock) => {
                  const status = getStockStatus(stock.quantite);
                  const totalValue = (stock.quantite * stock.prix_unitaire || 0).toFixed(2);

                  return (
                    <tr key={stock._id} className="hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors divide-x divide-gray-200 dark:divide-slate-700">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="h-10 w-10 flex-shrink-0 bg-brand-50 dark:bg-brand-900 rounded-lg flex items-center justify-center border border-brand-100 dark:border-brand-800">
                            <span className="text-brand-600 dark:text-brand-400 font-bold text-sm">
                              {stock.produit?.nom?.charAt(0) || '?'}
                            </span>
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-bold text-slate-900 dark:text-white truncate max-w-[200px]" title={stock.produit?.nom || 'N/A'}>
                              {stock.produit?.nom || 'N/A'}
                            </div>
                            <div className="text-xs text-gray-500">
                              <ProductCodeBadge produit={stock.produit} size="xs" />
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600 dark:text-slate-400 font-medium">
                        <div className="truncate max-w-[150px]" title={stock.entrepot?.nom || 'N/A'}>
                          {stock.entrepot?.nom || 'N/A'}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm font-black text-slate-900 dark:text-white">
                          {stock.quantite}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600 dark:text-slate-400 font-medium">
                        {stock.prix_unitaire?.toFixed(2) || '0.00'} DT
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-brand-600 dark:text-brand-400">
                        {totalValue} DT
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-3 py-1 inline-flex text-[10px] leading-5 font-bold rounded-full border shadow-sm ${status.color}`}>
                          {status.label}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-1">
                        <button
                          onClick={() => onEdit(stock)}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                          title="Modifier"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                        <button
                          onClick={() => onDelete(stock._id)}
                          className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                          title="Supprimer"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </td>
                    </tr>
                  );
                }) : (
                  <tr>
                    <td colSpan="7" className="px-6 py-12 text-center text-gray-500 dark:text-slate-400 bg-white dark:bg-slate-800 transition-colors">
                      {searchTerm ? 'Aucun résultat trouvé' : 'Aucun stock disponible'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {sortedStocks.length > 0 && (
        <div className="px-6 py-4 bg-gray-50/50 dark:bg-slate-900/30 border-t border-gray-200 dark:border-slate-700 transition-colors">
          <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
            Affichage de {sortedStocks.length} article{sortedStocks.length > 1 ? 's' : ''} sur {stocks.length}
          </p>
        </div>
      )}
    </div>
  );
};

export default StockTable;
