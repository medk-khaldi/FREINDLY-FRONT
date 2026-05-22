import React, { Suspense, lazy, memo } from 'react';

// Lazy loading des composants d'onglets
const OverviewTab = lazy(() => import('./tabs/OverviewTab'));
const ConsolidatedStock = lazy(() => import('./ConsolidatedStock'));
const StockManagement = lazy(() => import('./StockManagement'));
const ProductsManagement = lazy(() => import('./ProductsManagement'));
const OrdersTable = lazy(() => import('./OrdersTable'));
const LivraisonsTable = lazy(() => import('./LivraisonsTable'));
const VoyagesTable = lazy(() => import('./VoyagesTable'));
const ChauffeursTable = lazy(() => import('./ChauffeursTable'));

// Composant de loading réutilisable
const TabLoader = memo(() => (
  <div className="flex flex-col justify-center items-center h-96">
    <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600 mb-4"></div>
    <p className="text-gray-600 font-medium">Chargement...</p>
  </div>
));

TabLoader.displayName = 'TabLoader';

const OptimizedTabContent = memo(({ 
  activeTab, 
  onTabChange,
  onShowCreateOrderModal,
  // Props pour les différents onglets
  stocks,
  products,
  orders,
  deliveries,
  entrepots,
  chauffeurs,
  camions,
  voyages,
  pointsDeVente,
  categories,
  marques,
  unites,
  lots,
  // Handlers
  onAddStock,
  onEditStock,
  onDeleteStock,
  onAddProduct,
  onEditProduct,
  onDeleteProduct,
  // ... autres handlers
}) => {
  const renderTabContent = () => {
    switch (activeTab) {
      case "overview":
        return (
          <OverviewTab 
            onTabChange={onTabChange}
            onShowCreateOrderModal={onShowCreateOrderModal}
          />
        );

      case "consolidated":
        return (
          <ConsolidatedStock
            stocks={stocks}
            products={products}
            categories={categories}
            marques={marques}
            unites={unites}
          />
        );

      case "stock":
        return (
          <StockManagement
            stocks={stocks}
            products={products}
            entrepots={entrepots}
            categories={categories}
            marques={marques}
            unites={unites}
            lots={lots}
            onAdd={onAddStock}
            onEdit={onEditStock}
            onDelete={onDeleteStock}
          />
        );

      case "products":
        return (
          <ProductsManagement
            products={products}
            categories={categories}
            marques={marques}
            unites={unites}
            onAdd={onAddProduct}
            onEdit={onEditProduct}
            onDelete={onDeleteProduct}
          />
        );

      case "orders":
        return (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-3xl font-bold text-gray-900 mb-2">Gestion des Commandes</h2>
                <p className="text-gray-600">Workflow complet: Créer → Préparer → Diviser en Livraisons → Assigner Voyages</p>
              </div>
              <button
                onClick={onShowCreateOrderModal}
                className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 shadow-lg hover:shadow-xl font-medium"
              >
                + Créer Commande
              </button>
            </div>
            <OrdersTable orders={orders} />
          </div>
        );

      case "deliveries":
        return <LivraisonsTable deliveries={deliveries} />;

      case "voyages":
        return <VoyagesTable voyages={voyages} />;

      case "users":
        return <ChauffeursTable chauffeurs={chauffeurs} />;

      default:
        return (
          <div className="text-center py-12">
            <p className="text-gray-500">Onglet non trouvé</p>
          </div>
        );
    }
  };

  return (
    <Suspense fallback={<TabLoader />}>
      {renderTabContent()}
    </Suspense>
  );
});

OptimizedTabContent.displayName = 'OptimizedTabContent';

export default OptimizedTabContent;