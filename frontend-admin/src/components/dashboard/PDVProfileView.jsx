import React, { useState, useEffect, useMemo } from 'react';
import { 
  ArrowLeftIcon, 
  BanknotesIcon, 
  ClockIcon, 
  CheckCircleIcon, 
  ChartBarIcon,
  XMarkIcon,
  ArrowPathIcon,
  MapPinIcon,
  CurrencyDollarIcon,
  CalendarIcon,
  FunnelIcon,
  UserIcon
} from '@heroicons/react/24/outline';
import { 
  PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer,
  BarChart, Bar, XAxis, CartesianGrid, YAxis
} from 'recharts';
import pdvStatsService from '../../services/pdvStatsService';
import PDVHistoryTable from './PDVHistoryTable';
import { useTheme } from '../../contexts/ThemeContext';

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444'];

const PDVProfileView = ({ pdvId, onBack }) => {
  const { isDark } = useTheme();
  const [stats, setStats] = useState(null);
  const [history, setHistory] = useState([]);
  const [dateStart, setDateStart] = useState('');
  const [dateEnd, setDateEnd] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [recalculating, setRecalculating] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [statsData, historyData] = await Promise.all([
        pdvStatsService.getPDVStats(pdvId),
        pdvStatsService.getPDVHistory(pdvId)
      ]);
      setStats(statsData);
      setHistory(historyData);
    } catch (err) {
      setError("Erreur lors du chargement des données");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [pdvId]);

  const handleRecalculate = async () => {
    setRecalculating(true);
    try {
      await pdvStatsService.recalculateStats(pdvId);
      await fetchData();
    } catch (err) {
      console.error(err);
    } finally {
      setRecalculating(false);
    }
  };

  // 🚀 NOUVEAU: Calcul dynamique des statistiques selon les dates choisies
  const derivedStats = useMemo(() => {
    if (!history || history.length === 0) return stats;
    
    // Si pas de dates choisies, retourner les stats globales
    if (!dateStart && !dateEnd) return stats;

    // Filtrer l'historique par date
    const filtered = history.filter(item => {
      const itemDate = new Date(item.date_creation);
      if (dateStart) {
        const start = new Date(dateStart);
        start.setHours(0, 0, 0, 0);
        if (itemDate < start) return false;
      }
      if (dateEnd) {
        const end = new Date(dateEnd);
        end.setHours(23, 59, 59, 999);
        if (itemDate > end) return false;
      }
      return true;
    });

    // Calculer les métriques
    let revenue = 0;
    let paid = 0;
    let deliveredCount = 0;
    let failedCount = 0;
    let cancelledCount = 0;
    const payments = { especes: 0, cheque: 0, virement: 0, autre: 0 };
    const monthlyMap = {};

    filtered.forEach(item => {
      if (item.statut === 'LIVREE' || item.statut === 'PARTIELLE' || ['PAYEE', 'PARTIELLEMENT_PAYEE'].includes(item.statut_paiement)) {
        revenue += (item.montant_total || 0);
        deliveredCount++;
        
        // Month grouping for trend
        const month = new Date(item.date_creation).toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' });
        if (!monthlyMap[month]) monthlyMap[month] = { month, revenue: 0, orderCount: 0 };
        monthlyMap[month].revenue += (item.montant_total || 0);
        monthlyMap[month].orderCount++;
      }
      
      if (item.statut === 'ECHEC') failedCount++;
      if (item.statut === 'ANNULEE') cancelledCount++;
      
      paid += (item.montant_paye || 0);
      
      // Payments breakdown
      if (item.paiements && item.paiements.length > 0) {
        item.paiements.forEach(p => {
          const m = p.methode?.toLowerCase();
          if (payments[m] !== undefined) payments[m] += (p.montant || 0);
          else payments.autre += (p.montant || 0);
        });
      }
    });

    return {
      ...stats,
      totalRevenue: revenue,
      totalPaid: paid,
      totalOutstanding: Math.max(0, revenue - paid),
      orderCount: filtered.length,
      failedCount,
      cancelledCount,
      successRate: filtered.length > 0 ? (deliveredCount / filtered.length) * 100 : 0,
      averageOrderValue: deliveredCount > 0 ? revenue / deliveredCount : 0,
      paymentMethods: {
        especes: { total: payments.especes },
        cheque: { total: payments.cheque },
        virement: { total: payments.virement },
        autre: { total: payments.autre }
      },
      monthlyHistory: Object.values(monthlyMap),
      isFiltered: true
    };
  }, [stats, history, dateStart, dateEnd]);

  if (loading) return (
    <div className="flex flex-col justify-center items-center h-96 gap-4">
      <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-emerald-600"></div>
      <p className="text-slate-400 font-bold animate-pulse">Chargement des analyses...</p>
    </div>
  );

  if (error || !stats) return (
    <div className="p-12 text-center bg-white dark:bg-slate-800 rounded-3xl border border-rose-100 dark:border-rose-900/30 shadow-xl max-w-lg mx-auto mt-10">
      <div className="bg-rose-50 dark:bg-rose-900/30 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6 text-rose-500 dark:text-rose-400">
        <XMarkIcon className="w-8 h-8" />
      </div>
      <h3 className="text-xl font-black text-slate-900 dark:text-white mb-2">Oups !</h3>
      <p className="text-slate-500 dark:text-slate-400 mb-8">{error || "Nous n'avons pas pu récupérer les données de ce point de vente."}</p>
      <button onClick={onBack} className="bg-slate-900 dark:bg-emerald-600 text-white px-8 py-3 rounded-2xl font-black text-sm hover:bg-slate-800 dark:hover:bg-emerald-700 transition-all flex items-center justify-center mx-auto gap-2">
        <ArrowLeftIcon className="w-5 h-5" /> Retour à la liste
      </button>
    </div>
  );

  const currentStats = derivedStats || stats;

  const paymentData = [
    { name: 'Espèces', value: currentStats.paymentMethods?.especes?.total || 0 },
    { name: 'Chèque', value: currentStats.paymentMethods?.cheque?.total || 0 },
    { name: 'Virement', value: currentStats.paymentMethods?.virement?.total || 0 },
    { name: 'Autre', value: currentStats.paymentMethods?.autre?.total || 0 }
  ].filter(d => d.value > 0);

  const getRankColor = (rank) => {
    switch(rank) {
      case 'VIP': return 'bg-amber-500 shadow-amber-200';
      case 'GOLD': return 'bg-yellow-500 shadow-yellow-200';
      case 'SILVER': return 'bg-blue-500 shadow-blue-200';
      case 'BRONZE': return 'bg-orange-500 shadow-orange-200';
      default: return 'bg-slate-500 shadow-slate-200';
    }
  };

  return (
    <div className="space-y-8 animate-fade-in pb-20">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 px-4 sm:px-0">
        <div className="space-y-4">
          <button 
            onClick={onBack}
            className="flex items-center text-slate-400 dark:text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors font-black text-[10px] uppercase tracking-[0.2em]"
          >
            <ArrowLeftIcon className="w-4 h-4 mr-2" /> Retour à la liste
          </button>
          
          <div className="flex flex-wrap items-center gap-3">
            <span className={`text-white px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest shadow-lg ${getRankColor(stats.ranking)}`}>
              Rank {stats.ranking || 'NOUVEAU'}
            </span>
          </div>

          <div className="space-y-1">
            <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tight">
              {stats.pointDeVente?.nom || "Point de Vente"}
            </h1>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-wider">
               <span className="flex items-center gap-2"><MapPinIcon className="w-4 h-4 text-emerald-500" /> {stats.pointDeVente?.adresse ? stats.pointDeVente.adresse.split('(')[0].trim() : 'Pas d\'adresse'}</span>
               {stats.pointDeVente?.telephone && <span className="flex items-center gap-2">📞 {stats.pointDeVente.telephone}</span>}
            </div>
          </div>
        </div>
        
        <div className="flex flex-wrap items-center gap-4">
          <button 
            onClick={handleRecalculate}
            disabled={recalculating}
            className={`flex items-center justify-center gap-2 px-6 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl font-black text-xs uppercase tracking-widest shadow-soft hover:bg-slate-50 dark:hover:bg-slate-700 transition-all ${recalculating ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <ArrowPathIcon className={`w-4 h-4 ${recalculating ? 'animate-spin' : ''}`} />
            {recalculating ? 'Recalcul...' : 'Sync Stats'}
          </button>

          <div className="bg-white dark:bg-slate-800 p-5 rounded-3xl shadow-soft border border-emerald-100 dark:border-emerald-900/30 flex items-center gap-8">
            <div className="flex items-center gap-4">
              <div className="relative flex items-center justify-center">
                <svg className="w-16 h-16 transform -rotate-90">
                  <circle
                    cx="32"
                    cy="32"
                    r="28"
                    stroke="currentColor"
                    strokeWidth="6"
                    fill="transparent"
                    className="text-slate-100 dark:text-slate-700"
                  />
                  <circle
                    cx="32"
                    cy="32"
                    r="28"
                    stroke="currentColor"
                    strokeWidth="6"
                    fill="transparent"
                    strokeDasharray={175.9}
                    strokeDashoffset={175.9 - (175.9 * (currentStats.successRate || 0)) / 100}
                    className="text-emerald-500"
                    strokeLinecap="round"
                  />
                </svg>
                <span className="absolute text-xs font-black text-emerald-600 dark:text-emerald-500">
                  {Math.round(currentStats.successRate || 0)}%
                </span>
              </div>
              <div>
                <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">Taux de Succès</p>
                <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400">Livraisons réussies</p>
              </div>
            </div>
            <div className="h-10 w-px bg-slate-100 dark:bg-slate-700"></div>
            <div className="text-center">
              <p className="text-[10px] text-slate-400 dark:text-slate-500 font-black uppercase tracking-widest mb-1">Dernière Vente</p>
              <p className="text-sm font-black text-slate-700 dark:text-slate-300">
                {currentStats.lastOrderDate ? new Date(currentStats.lastOrderDate).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' }) : 'N/A'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 🚀 NOUVEAU: Barre de Filtres de Date */}
      <div className="bg-white dark:bg-slate-800 p-4 rounded-3xl shadow-soft border border-slate-100 dark:border-slate-700 flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2 text-slate-400 dark:text-slate-500 font-black text-[10px] uppercase tracking-widest px-2">
          <FunnelIcon className="w-4 h-4" /> Filtre temporel
        </div>
        <div className="flex items-center gap-2">
           <input 
             type="date" 
             value={dateStart}
             onChange={(e) => setDateStart(e.target.value)}
             className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500"
             style={{ colorScheme: isDark ? 'dark' : 'light' }}
           />
           <span className="text-slate-300 dark:text-slate-600 font-bold">à</span>
           <input 
             type="date" 
             value={dateEnd}
             onChange={(e) => setDateEnd(e.target.value)}
             className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500"
             style={{ colorScheme: isDark ? 'dark' : 'light' }}
           />
        </div>
        {(dateStart || dateEnd) && (
          <button 
            onClick={() => { setDateStart(''); setDateEnd(''); }}
            className="text-[10px] font-black text-rose-500 uppercase tracking-widest hover:bg-rose-50 px-3 py-1.5 rounded-xl transition-all"
          >
            Effacer le filtre
          </button>
        )}
        {currentStats.isFiltered && (
          <div className="ml-auto flex items-center gap-2 bg-emerald-50 text-emerald-700 px-4 py-1.5 rounded-2xl border border-emerald-100 animate-pulse">
            <span className="w-2 h-2 bg-emerald-500 rounded-full"></span>
            <p className="text-[10px] font-black uppercase tracking-widest">Affichage Filtré</p>
          </div>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 sm:gap-6 px-4 sm:px-0">
        <StatCard 
          title="CA Période" 
          value={`${(currentStats.totalRevenue || 0).toLocaleString()} DT`} 
          subtitle="Commandes livrées"
          icon={<BanknotesIcon className="w-8 h-8 text-emerald-600" />}
          color="border-emerald-500 shadow-emerald-100"
          glowColor="dark:shadow-emerald-500/10"
        />
        <StatCard 
          title="Encaissements" 
          value={`${(currentStats.totalPaid || 0).toLocaleString()} DT`} 
          subtitle={`${Math.round((currentStats.totalPaid / (currentStats.totalRevenue || 1)) * 100)}% récupéré`}
          icon={<CheckCircleIcon className="w-8 h-8 text-blue-600" />}
          color="border-blue-500 shadow-blue-100"
          glowColor="dark:shadow-blue-500/10"
        />
        <StatCard 
          title="Restant à Payer" 
          value={`${(currentStats.totalOutstanding || 0).toLocaleString()} DT`} 
          subtitle="En attente"
          icon={<ClockIcon className="w-8 h-8 text-amber-500" />}
          color="border-amber-500 shadow-amber-100"
          glowColor="dark:shadow-amber-500/10"
        />
        <StatCard 
          title="Responsable" 
          value={stats.pointDeVente?.responsable_nom || 'N/A'} 
          subtitle="Contact principal"
          icon={<UserIcon className="w-8 h-8 text-indigo-600" />}
          color="border-indigo-500 shadow-indigo-100"
          glowColor="dark:shadow-indigo-500/10"
        />
        <StatCard 
          title="Panier Moyen" 
          value={`${Math.round(currentStats.averageOrderValue || 0)} DT`} 
          subtitle={`${currentStats.orderCount || 0} commandes`}
          icon={<ChartBarIcon className="w-8 h-8 text-purple-600" />}
          color="border-purple-500 shadow-purple-100"
          glowColor="dark:shadow-purple-500/10"
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Payment Logic Chart */}
        <div className="bg-white dark:bg-slate-800 p-8 rounded-3xl shadow-soft border border-slate-100 dark:border-slate-700 flex flex-col">
          <h3 className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-8 flex items-center gap-2">
            <CurrencyDollarIcon className="w-4 h-4" /> Répartition par Paiement
          </h3>
          <div className="h-64 flex-1">
            {paymentData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={paymentData}
                    cx="50%"
                    cy="50%"
                    innerRadius={65}
                    outerRadius={85}
                    paddingAngle={10}
                    dataKey="value"
                    stroke="none"
                  >
                    {paymentData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)', padding: '12px' }}
                  />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-slate-300 dark:text-slate-600 gap-4">
                <BanknotesIcon className="w-12 h-12 opacity-20" />
                <p className="font-black text-xs uppercase tracking-widest">Aucun encaissement</p>
              </div>
            )}
          </div>
        </div>

        {/* Monthly Trend Chart */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-800 p-8 rounded-3xl shadow-soft border border-slate-100 dark:border-slate-700 relative overflow-hidden">
          <div className="absolute -right-10 -bottom-10 opacity-[0.03]">
             <ChartBarIcon className="w-64 h-64 text-slate-900 dark:text-white" />
          </div>
          <h3 className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-8 flex items-center gap-2">
            <CalendarIcon className="w-4 h-4" /> {currentStats.isFiltered ? "Performance Période" : "Performance Mensuelle (LIVRÉ)"}
          </h3>
          <div className="h-64 lg:h-72">
            {currentStats.monthlyHistory?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={currentStats.monthlyHistory}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis 
                    dataKey="month" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{fill: '#94a3b8', fontSize: 10, fontWeight: 'bold'}}
                  />
                  <YAxis hide />
                  <Tooltip 
                    cursor={{fill: '#f8fafc'}}
                    contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)' }}
                  />
                  <Bar 
                    dataKey="revenue" 
                    fill="#10b981" 
                    radius={[10, 10, 0, 0]} 
                    barSize={40}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-slate-300 dark:text-slate-600 gap-3">
                <CalendarIcon className="w-12 h-12 opacity-20" />
                <p className="font-black text-[10px] uppercase tracking-widest text-center max-w-[200px]">
                  {currentStats.orderCount > 0 
                    ? "En attente de livraisons pour générer l'historique" 
                    : "Aucune commande pour ce point de vente"}
                </p>
              </div>
            )}
          </div>

          <div className="mt-6 flex justify-between items-end border-t border-slate-50 dark:border-slate-700 pt-6">
             <div className="space-y-1">
                <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">Commandes Totales</p>
                <p className="text-3xl font-black text-slate-900 dark:text-white">{currentStats.orderCount || 0}</p>
             </div>
             <div className="text-right space-y-2">
                <div className="flex items-center justify-end gap-2">
                   <span className="block w-3 h-1.5 bg-emerald-500 rounded-full"></span>
                   <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase">Livraisons: {currentStats.orderCount - (currentStats.failedCount || 0) - (currentStats.cancelledCount || 0)}</span>
                </div>
                <div className="flex items-center justify-end gap-2">
                   <span className="block w-3 h-1.5 bg-rose-500 rounded-full"></span>
                   <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase">Échecs: {currentStats.failedCount || 0}</span>
                </div>
             </div>
          </div>
        </div>
      </div>

      {/* Enhanced History Table */}
      <div className="pt-4">
        <PDVHistoryTable 
          history={history} 
          dateStart={dateStart} 
          dateEnd={dateEnd} 
          onDateChange={(start, end) => {
            setDateStart(start);
            setDateEnd(end);
          }}
        />
      </div>
    </div>
  );
};

const StatCard = ({ title, value, subtitle, icon, color, glowColor }) => (
  <div className={`bg-white dark:bg-slate-800 p-6 rounded-3xl shadow-soft dark:shadow-2xl border-l-8 ${color} ${glowColor} transition-all hover:scale-[1.02] cursor-default relative overflow-hidden group`}>
    <div className="absolute -right-6 -top-6 w-24 h-24 bg-current opacity-[0.03] rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700"></div>
    <div className="flex justify-between items-start relative z-10">
      <div>
        <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2">{title}</p>
        <p className="text-2xl font-black text-slate-900 dark:text-white leading-tight">{value}</p>
        <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-2 font-black uppercase tracking-tighter">{subtitle}</p>
      </div>
      <div className="bg-slate-50 dark:bg-slate-700/50 p-3 rounded-2xl shadow-inner group-hover:rotate-6 transition-transform">
        {icon}
      </div>
    </div>
  </div>
);

export default PDVProfileView;
