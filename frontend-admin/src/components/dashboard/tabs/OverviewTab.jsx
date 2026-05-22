import React, { memo } from 'react';
import { useStocks, useProducts, useOrders, useDeliveries, useVoyages, useChauffeurs } from '../../../hooks/useOptimizedData';
import InventoryMetrics from '../InventoryMetrics';

const OverviewTab = memo(({ onTabChange, onShowCreateOrderModal }) => {
  const { data: stocks = [], isLoading: stocksLoading } = useStocks();
  const { data: products = [], isLoading: productsLoading } = useProducts();
  const { data: orders = [], isLoading: ordersLoading } = useOrders();
  const { data: deliveries = [], isLoading: deliveriesLoading } = useDeliveries();
  const { data: voyages = [], isLoading: voyagesLoading } = useVoyages();
  const { data: chauffeurs = [], isLoading: chauffeursLoading } = useChauffeurs();

  const isLoading = stocksLoading || productsLoading || ordersLoading || deliveriesLoading;

  if (isLoading) {
    return (
      <div className="flex flex-col justify-center items-center h-96">
        <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600 mb-4"></div>
        <p className="text-gray-600 font-medium">Chargement des données...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Vue d'ensemble</h2>
        </div>
      </div>

      {/* Métriques principales */}
      <InventoryMetrics
        stocks={stocks}
        products={products}
        orders={orders}
        deliveries={deliveries}
      />

      {/* Actions rapides */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Actions rapides</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <button
            onClick={onShowCreateOrderModal}
            className="flex flex-col items-center p-4 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors border border-blue-200"
          >
            <span className="text-3xl mb-2">📋</span>
            <span className="text-sm font-medium text-blue-900">Nouvelle commande</span>
          </button>

          <button
            onClick={() => onTabChange("voyages")}
            className="flex flex-col items-center p-4 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors border border-indigo-200"
          >
            <span className="text-3xl mb-2">🚛</span>
            <span className="text-sm font-medium text-indigo-900">Voyages</span>
          </button>

          <button
            onClick={() => onTabChange("stock")}
            className="flex flex-col items-center p-4 bg-green-50 hover:bg-green-100 rounded-lg transition-colors border border-green-200"
          >
            <span className="text-3xl mb-2">📦</span>
            <span className="text-sm font-medium text-green-900">Gérer stock</span>
          </button>

          <button
            onClick={() => onTabChange("deliveries")}
            className="flex flex-col items-center p-4 bg-orange-50 hover:bg-orange-100 rounded-lg transition-colors border border-orange-200"
          >
            <span className="text-3xl mb-2">📄</span>
            <span className="text-sm font-medium text-orange-900">Livraisons</span>
          </button>
        </div>
      </div>

      {/* Statistiques Voyages et Chauffeurs - Minimisées */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Voyages en cours */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3">
          <div className="flex items-center justify-between mb-1">
            <div className="h-8 w-8 bg-blue-100 rounded-lg flex items-center justify-center">
              <span className="text-lg">🚛</span>
            </div>
            <button
              onClick={() => onTabChange("voyages")}
              className="px-2 py-1 text-xs font-medium text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded transition-colors"
            >
              Voir
            </button>
          </div>
          <h3 className="text-xs font-medium text-gray-600">Voyages en cours</h3>
          <p className="text-xl font-bold text-blue-600">
            {voyagesLoading ? '...' : voyages.filter(v => v.statut === 'EN_COURS').length}
          </p>
          <p className="text-xs text-gray-500">
            Total: {voyagesLoading ? '...' : voyages.length}
          </p>
        </div>

        {/* Chauffeurs en cours */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3">
          <div className="flex items-center justify-between mb-1">
            <div className="h-8 w-8 bg-orange-100 rounded-lg flex items-center justify-center">
              <span className="text-lg">👨‍✈️</span>
            </div>
            <button
              onClick={() => onTabChange("users")}
              className="px-2 py-1 text-xs font-medium text-orange-600 bg-orange-50 hover:bg-orange-100 rounded transition-colors"
            >
              Gérer
            </button>
          </div>
          <h3 className="text-xs font-medium text-gray-600">Chauffeurs en cours</h3>
          <p className="text-xl font-bold text-orange-600">
            {chauffeursLoading ? '...' : chauffeurs.filter(c => c.statut === 'en service').length}
          </p>
          <p className="text-xs text-gray-500">
            Actifs en mission
          </p>
        </div>

        {/* Chauffeurs libres */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3">
          <div className="flex items-center justify-between mb-1">
            <div className="h-8 w-8 bg-green-100 rounded-lg flex items-center justify-center">
              <span className="text-lg">✅</span>
            </div>
            <button
              onClick={() => onTabChange("users")}
              className="px-2 py-1 text-xs font-medium text-green-600 bg-green-50 hover:bg-green-100 rounded transition-colors"
            >
              Voir
            </button>
          </div>
          <h3 className="text-xs font-medium text-gray-600">Chauffeurs libres</h3>
          <p className="text-xl font-bold text-green-600">
            {chauffeursLoading ? '...' : chauffeurs.filter(c => c.statut === 'hors service').length}
          </p>
          <p className="text-xs text-gray-500">
            Disponibles
          </p>
        </div>
      </div>
    </div>
  );
});

OverviewTab.displayName = 'OverviewTab';

export default OverviewTab;