import React, { useState, useEffect } from 'react';
import { getRetoursStats } from '../../services/retourService';

const RetoursStats = ({ onCreateRetour, dateFilter }) => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchStats();
  }, [dateFilter]);

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError(null);

      const filters = {
        dateDebut: dateFilter.dateDebut,
        dateFin: dateFilter.dateFin
      };

      const data = await getRetoursStats(filters);
      setStats(data);
    } catch (err) {
      console.error('Erreur chargement stats:', err);
      setError('Impossible de charger les statistiques');
    } finally {
      setLoading(false);
    }
  };



  if (loading && !stats) {
    return (
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-soft dark:shadow-soft-dark p-8 border border-slate-200/60 dark:border-slate-700/50 transition-all duration-300">
        <div className="animate-pulse space-y-6">
          <div className="flex justify-between items-center">
            <div className="h-8 bg-slate-100 dark:bg-slate-700/50 rounded-xl w-48"></div>
            <div className="h-10 bg-slate-100 dark:bg-slate-700/50 rounded-xl w-32"></div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2].map(i => (
              <div key={i} className="h-32 bg-slate-100 dark:bg-slate-700/50 rounded-2xl"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Actions */}
      <div className="flex justify-end">
        {onCreateRetour && (
          <button
            onClick={onCreateRetour}
            className="px-6 py-3 bg-brand-600 hover:bg-brand-700 text-white rounded-xl transition-all flex items-center gap-2 text-sm font-black uppercase tracking-widest shadow-lg shadow-brand-500/20 active:scale-95 group"
          >
            <div className="bg-white/20 p-1 rounded-lg group-hover:rotate-90 transition-transform duration-300">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 4v16m8-8H4" />
              </svg>
            </div>
            Nouveau Retour
          </button>
        )}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Total Retours */}
        <div className="relative group overflow-hidden bg-white dark:bg-slate-800 p-8 rounded-3xl border border-slate-200/60 dark:border-slate-700/50 shadow-soft hover:shadow-xl transition-all duration-300">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-32 w-32 bg-blue-500/5 rounded-full blur-2xl group-hover:scale-125 transition-transform duration-700"></div>
          <div className="relative flex items-center gap-6">
            <div className="h-16 w-16 bg-blue-50 dark:bg-blue-900/30 rounded-2xl flex items-center justify-center text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-800 shadow-sm shadow-blue-500/10 group-hover:scale-110 transition-transform">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 15v-1a4 4 0 00-4-4H8m0 0l3 3m-3-3l3-3m9 14V5a2 2 0 00-2-2H6a2 2 0 00-2 2v16l4-2 4 2 4-2 4 2z" />
              </svg>
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] mb-1">Total Retours</p>
              <p className="text-4xl font-display font-black text-slate-900 dark:text-white tracking-tight">
                {stats?.totalRetours || 0}
              </p>
            </div>
          </div>
        </div>

        {/* Quantité Totale */}
        <div className="relative group overflow-hidden bg-white dark:bg-slate-800 p-8 rounded-3xl border border-slate-200/60 dark:border-slate-700/50 shadow-soft hover:shadow-xl transition-all duration-300">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-32 w-32 bg-orange-500/5 rounded-full blur-2xl group-hover:scale-125 transition-transform duration-700"></div>
          <div className="relative flex items-center gap-6">
            <div className="h-16 w-16 bg-orange-50 dark:bg-orange-900/30 rounded-2xl flex items-center justify-center text-orange-600 dark:text-orange-400 border border-orange-100 dark:border-orange-800 shadow-sm shadow-orange-500/10 group-hover:scale-110 transition-transform">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] mb-1">Articles Retournés</p>
              <p className="text-4xl font-display font-black text-slate-900 dark:text-white tracking-tight">
                {stats?.quantiteTotale || 0}
              </p>
            </div>
          </div>
        </div>
      </div>

      {stats?.totalRetours === 0 && !loading && (
        <div className="bg-slate-50 dark:bg-slate-900/30 rounded-2xl p-12 text-center border border-dashed border-slate-200 dark:border-slate-700 animate-fade-in">
          <div className="bg-white dark:bg-slate-800 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-sm border border-slate-100 dark:border-slate-700">
            <svg className="w-8 h-8 text-slate-300 dark:text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </div>
          <p className="text-sm font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
            Aucun retour enregistré pour cette période
          </p>
        </div>
      )}
    </div>
  );
};

export default RetoursStats;
