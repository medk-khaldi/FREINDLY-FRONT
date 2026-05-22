import React from 'react';
import { CubeIcon, ExclamationTriangleIcon, ClipboardDocumentListIcon, TruckIcon } from "@heroicons/react/24/solid";

const InventoryMetrics = ({ stocksConsolides = [], products = [], orders = [], deliveries = [] }) => {
  // Calculer les métriques basées sur le stock consolidé
  const productsWithStock = stocksConsolides.filter(sc => sc.quantite_disponible > 0);
  const inStockCount = productsWithStock.length;

  // Produits JAMAIS mis en stock (quantite_entree_totale === 0)
  const newProductsCount = stocksConsolides.filter(sc => (sc.quantite_entree_totale || 0) === 0).length;

  // Produits qui ONT été en stock (entree > 0) mais sont maintenant à 0 disponible (Vraie rupture)
  const outOfStockCount = stocksConsolides.filter(sc => 
    (sc.quantite_disponible || 0) === 0 && (sc.quantite_entree_totale || 0) > 0
  ).length;

  // Calculer les alertes (seulement ceux qui ont du stock mais en dessous du seuil)
  const lowStockCount = stocksConsolides.filter(sc => {
    const disponible = sc.quantite_disponible || 0;
    const seuil = sc.produit?.seuil_minimum || 0;
    return disponible > 0 && disponible <= seuil;
  }).length;

  const pendingOrders = orders.filter(o =>
    ['EN_ATTENTE', 'PREPARATION'].includes(o.statut)
  ).length;

  const activeDeliveries = deliveries.filter(d =>
    ['EN_COURS', 'TRANSIT'].includes(d.statut)
  ).length;

  const metrics = [
    {
      title: 'Total Produits',
      value: products.length,
      icon: <CubeIcon className="w-10 h-10 text-brand-500" />,
      color: 'from-brand-500 to-indigo-600',
      bgColor: 'bg-brand-50/50 dark:bg-brand-900/20',
      subtitle: `${inStockCount} actifs, ${newProductsCount} nouveaux`,
      changeType: 'neutral'
    },
    {
      title: 'Alertes Stocks',
      value: outOfStockCount + lowStockCount,
      icon: <ExclamationTriangleIcon className="w-10 h-10 text-orange-500" />,
      color: 'from-orange-500 to-red-600',
      bgColor: 'bg-orange-50/50 dark:bg-orange-900/20',
      subtitle: outOfStockCount > 0
        ? `${outOfStockCount} rupture${outOfStockCount > 1 ? 's' : ''}, ${lowStockCount} alerte${lowStockCount > 1 ? 's' : ''}`
        : `${lowStockCount} produit${lowStockCount > 1 ? 's' : ''} en alerte`,
      changeType: (outOfStockCount > 0 || lowStockCount > 0) ? 'warning' : 'neutral'
    },
    {
      title: 'Commandes Actives',
      value: pendingOrders,
      icon: <ClipboardDocumentListIcon className="w-10 h-10 text-blue-500" />,
      color: 'from-blue-500 to-sky-600',
      bgColor: 'bg-blue-50/50 dark:bg-blue-900/20',
      subtitle: `${orders.length} commandes au total`,
      changeType: pendingOrders > 0 ? 'warning' : 'neutral'
    },
    {
      title: 'Livraisons Actives',
      value: activeDeliveries,
      icon: <TruckIcon className="w-10 h-10 text-purple-500" />,
      color: 'from-purple-500 to-pink-600',
      bgColor: 'bg-purple-50/50 dark:bg-purple-900/20',
      subtitle: `${deliveries.length} livraison${deliveries.length > 1 ? 's' : ''} au total`,
      changeType: activeDeliveries > 0 ? 'positive' : 'neutral'
    }
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
      {metrics.map((metric, index) => (
        <div
          key={index}
          className={`${metric.bgColor} rounded-2xl p-4 sm:p-6 border border-white/40 dark:border-slate-700/50 shadow-soft dark:shadow-soft-dark backdrop-blur-md hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group overflow-hidden relative`}
        >
          {/* Subtle background decoration */}
          <div className={`absolute -right-4 -top-4 w-16 h-16 sm:w-24 sm:h-24 rounded-full bg-gradient-to-br ${metric.color} opacity-5 group-hover:opacity-10 transition-opacity duration-500`}></div>

          <div className="flex items-start justify-between relative z-10 gap-2">
            <div className="flex-1 min-w-0">
              <p className="text-[9px] sm:text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-0.5 sm:mb-1 group-hover:text-slate-700 dark:group-hover:text-slate-200 transition-colors truncate">
                {metric.title}
              </p>
              <p className="text-xl sm:text-3xl font-black text-slate-900 dark:text-white mt-0.5 sm:mt-1">
                {metric.value}
              </p>
              {metric.subtitle && (
                <p className={`text-[10px] sm:text-xs mt-1.5 sm:mt-2 font-semibold leading-tight ${metric.changeType === 'warning' ? 'text-red-500 animate-pulse' : 'text-slate-500'
                  }`}>
                  {metric.subtitle}
                </p>
              )}
            </div>

            <div className={`hidden sm:flex items-center justify-center p-2.5 sm:p-3 rounded-2xl bg-white dark:bg-slate-800 shadow-sm border border-slate-100 dark:border-slate-700 transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110 shrink-0`}>
              <div className="w-6 h-6 sm:w-8 sm:h-8 flex items-center justify-center">
                {metric.icon}
              </div>
            </div>
          </div>

          {/* Progress bar at the bottom for visual flair */}
          <div className="absolute bottom-0 left-0 h-0.5 sm:h-1 w-full opacity-20 group-hover:opacity-40 transition-opacity">
            <div className={`h-full bg-gradient-to-r ${metric.color}`} style={{ width: '100%' }}></div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default InventoryMetrics;
