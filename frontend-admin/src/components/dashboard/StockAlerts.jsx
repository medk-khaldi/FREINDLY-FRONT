import React from 'react';
import { ExclamationTriangleIcon, XCircleIcon, CheckCircleIcon, CubeIcon } from '@heroicons/react/24/outline';
import ProductCodeBadge from '../common/ProductCodeBadge';

const StockAlerts = ({ stocks }) => {
  // Calculer les alertes basées sur le disponible et le seuil_minimum
  const lowStockItems = stocks.filter(s => {
    const quantite = s.quantite || 0;
    const quantiteReservee = s.quantite_reservee || 0;
    const disponible = quantite - quantiteReservee;
    const seuil = s.produit?.seuil_minimum || 0;
    return disponible <= seuil && disponible > 0;
  });
  
  const outOfStockItems = stocks.filter(s => {
    const quantite = s.quantite || 0;
    const quantiteTotale = s.quantite_totale || 0;
    const quantiteReservee = s.quantite_reservee || 0;
    const disponible = quantite - quantiteReservee;
    // On ne considère en rupture que si c'était en stock (quantiteTotale > 0)
    return disponible === 0 && quantiteTotale > 0;
  });

  if (lowStockItems.length === 0 && outOfStockItems.length === 0) {
    return (
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 border border-slate-200 dark:border-slate-700 shadow-sm transition-all text-center">
        <div className="mx-auto w-16 h-16 bg-emerald-100 dark:bg-emerald-900/30 rounded-full flex items-center justify-center mb-4">
          <CheckCircleIcon className="w-10 h-10 text-emerald-600 dark:text-emerald-400" />
        </div>
        <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-2">Inventaire Optimal</h3>
        <p className="text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
          Toutes les références sont au-dessus de leur seuil de sécurité. Aucune action immédiate n'est requise.
        </p>
      </div>
    );
  }

  const AlertCard = ({ items, type }) => {
    const isRupture = type === 'rupture';
    const bgColor = isRupture ? 'bg-rose-50 dark:bg-rose-900/10' : 'bg-amber-50 dark:bg-amber-900/10';
    const borderColor = isRupture ? 'border-rose-200 dark:border-rose-800/50' : 'border-amber-200 dark:border-amber-800/50';
    const textColor = isRupture ? 'text-rose-800 dark:text-rose-300' : 'text-amber-800 dark:text-amber-300';
    const iconColor = isRupture ? 'text-rose-600 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400';
    const Icon = isRupture ? XCircleIcon : ExclamationTriangleIcon;

    return (
      <div className={`${bgColor} border ${borderColor} rounded-2xl p-6 shadow-sm transition-all h-full`}>
        <div className="flex items-center gap-3 mb-6">
          <div className={`p-2 rounded-lg ${isRupture ? 'bg-rose-100 dark:bg-rose-900/30' : 'bg-amber-100 dark:bg-amber-900/30'}`}>
            <Icon className={`w-6 h-6 ${iconColor}`} />
          </div>
          <div>
            <h3 className={`font-bold ${textColor} text-lg`}>
              {isRupture ? 'Rupture de Stock' : 'Stock Faible'}
            </h3>
            <p className={`text-xs opacity-75 ${textColor} font-medium uppercase tracking-wider`}>
              {items.length} article{items.length > 1 ? 's' : ''} concerné{items.length > 1 ? 's' : ''}
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {items.slice(0, 5).map((stock) => {
            const quantite = stock.quantite || 0;
            const quantiteReservee = stock.quantite_reservee || 0;
            const disponible = quantite - quantiteReservee;
            const seuil = stock.produit?.seuil_minimum || 0;

            return (
              <div 
                key={stock._id} 
                className="bg-white dark:bg-slate-900/60 rounded-xl p-3 border border-slate-100 dark:border-slate-800 shadow-sm flex items-center justify-between group hover:border-slate-300 dark:hover:border-slate-600 transition-all"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 bg-slate-50 dark:bg-slate-800 rounded-lg flex items-center justify-center shrink-0 border border-slate-100 dark:border-slate-700">
                    <CubeIcon className="w-6 h-6 text-slate-400 group-hover:text-brand-500 transition-colors" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className={`font-bold text-sm truncate max-w-[150px] ${isRupture ? 'text-rose-900 dark:text-rose-100' : 'text-amber-900 dark:text-amber-100'}`} title={stock.produit?.nom}>
                        {stock.produit?.nom || 'Produit inconnu'}
                      </span>
                      <ProductCodeBadge produit={stock.produit} size="xs" />
                    </div>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium truncate">
                      📍 {stock.entrepot?.nom || 'Entrepôt non défini'}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="flex flex-col items-end">
                    <span className={`text-xs font-black px-2 py-0.5 rounded ${isRupture ? 'bg-rose-100 dark:bg-rose-900/30 text-rose-700 dark:text-rose-400' : 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400'}`}>
                      {isRupture ? 'Rupture' : `${disponible} dispo`}
                    </span>
                    {!isRupture && (
                      <span className="text-[9px] text-slate-500 dark:text-slate-400 font-bold mt-1 uppercase">
                        Seuil: {seuil}
                      </span>
                    )}
                    {quantiteReservee > 0 && (
                      <span className="text-[9px] text-rose-500 font-bold mt-0.5 italic">
                        {quantiteReservee} réservé
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          
          {items.length > 5 && (
            <button className={`w-full py-2 text-xs font-bold uppercase tracking-widest text-center border-2 border-dashed rounded-xl transition-all ${isRupture ? 'border-rose-200 dark:border-rose-800 text-rose-600 hover:bg-rose-100/50' : 'border-amber-200 dark:border-amber-800 text-amber-600 hover:bg-amber-100/50'}`}>
              + {items.length - 5} autres alertes
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {outOfStockItems.length > 0 && (
        <AlertCard items={outOfStockItems} type="rupture" />
      )}
      {lowStockItems.length > 0 && (
        <AlertCard items={lowStockItems} type="alerte" />
      )}
    </div>
  );
};

export default StockAlerts;
