import React, { useEffect, useState } from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';
import {
  CurrencyDollarIcon,
  ShoppingCartIcon,
  UsersIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  PresentationChartLineIcon
} from "@heroicons/react/24/outline";
import dashboardStatsService from '../../services/dashboardStatsService';
import { useTheme } from '../../contexts/ThemeContext';

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4'];

/* ─────────────────────────────────────────
   Custom legend rendered below the pie chart
   so it wraps natively on small screens
───────────────────────────────────────── */
const PieLegend = ({ data }) => (
  <div className="flex flex-wrap justify-center gap-x-3 gap-y-1.5 mt-4 px-2">
    {data.map((entry, i) => (
      <div key={i} className="flex items-center gap-1.5 min-w-0">
        <span
          className="flex-shrink-0 w-2.5 h-2.5 rounded-full"
          style={{ background: COLORS[i % COLORS.length] }}
        />
        <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-400 truncate max-w-[90px]">
          {entry.nom}
        </span>
      </div>
    ))}
  </div>
);

const DashboardAnalytics = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { isDark } = useTheme();

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await dashboardStatsService.getStats();
        setStats(data);
      } catch (err) {
        console.error("Erreur stats:", err);
        setError("Impossible de charger les statistiques. Veuillez réessayer plus tard.");
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  const themeColors = {
    text: isDark ? '#94A3B8' : '#64748B',
    grid: isDark ? '#334155' : '#E2E8F0',
    tooltipBg: isDark ? '#1E293B' : '#FFFFFF',
    tooltipBorder: isDark ? '#334155' : '#F1F5F9'
  };

  if (loading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 animate-pulse mt-8">
        {[1, 2, 3, 4].map(i => (
          <div key={i} className="h-28 bg-slate-100 dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800 p-6 rounded-2xl mt-8 text-center">
        <p className="text-red-600 dark:text-red-400 font-bold">{error}</p>
        <button 
          onClick={() => window.location.reload()} 
          className="mt-4 px-4 py-2 bg-red-600 text-white rounded-xl text-sm font-bold hover:bg-red-700 transition-colors"
        >
          Actualiser la page
        </button>
      </div>
    );
  }

  if (!stats) return null;

  const { revenue, salesTrend, topCustomers, revenueByCategory } = stats;

  const monthVariation = (revenue?.lastMonth || 0) > 0
    ? (((revenue?.thisMonth || 0) - (revenue?.lastMonth || 0)) / (revenue?.lastMonth || 0)) * 100
    : 0;

  const kpiData = [
    {
      title: "CA Total",
      value: `${(revenue?.lifetime || 0).toFixed(2)} DT`,
      subtitle: `${revenue?.totalOrders || 0} cmd. livrées`,
      icon: <CurrencyDollarIcon className="w-6 h-6 text-emerald-500" />,
      bgColor: "bg-emerald-50 dark:bg-emerald-900/20"
    },
    {
      title: "CA ce mois",
      value: `${(revenue?.thisMonth || 0).toFixed(2)} DT`,
      subtitle: `${monthVariation >= 0 ? '+' : ''}${monthVariation.toFixed(1)}% vs M-1`,
      icon: <PresentationChartLineIcon className="w-6 h-6 text-blue-500" />,
      bgColor: "bg-blue-50 dark:bg-blue-900/20",
      trend: monthVariation >= 0 ? 'up' : 'down'
    },
    {
      title: "Panier Moyen",
      value: `${(revenue?.avgOrderValue || 0).toFixed(2)} DT`,
      subtitle: "Par commande",
      icon: <ShoppingCartIcon className="w-6 h-6 text-brand-500" />,
      bgColor: "bg-brand-50 dark:bg-brand-900/20"
    },
    {
      title: "Top Clients",
      value: (topCustomers || []).length,
      subtitle: "Clients premium",
      icon: <UsersIcon className="w-6 h-6 text-amber-500" />,
      bgColor: "bg-amber-50 dark:bg-amber-900/20"
    }
  ];

  return (
    <div className="space-y-6 mt-6 animate-fade-in">

      {/* ── 1. KPI Cards – 2 cols mobile, 4 cols desktop ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        {kpiData.map((kpi, idx) => (
          <div
            key={idx}
            className={`${kpi.bgColor} p-4 sm:p-5 rounded-2xl border border-white/50 dark:border-slate-700 shadow-soft dark:shadow-soft-dark hover:-translate-y-0.5 transition-all`}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700">
                {kpi.icon}
              </div>
              {kpi.trend && (
                <div className={`flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-black shadow-sm ${
                  kpi.trend === 'up' 
                    ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/50 dark:border-emerald-800/50' 
                    : 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400 border border-red-200/50 dark:border-red-800/50'
                }`}>
                  {kpi.trend === 'up'
                    ? <ArrowTrendingUpIcon className="w-2.5 h-2.5" />
                    : <ArrowTrendingDownIcon className="w-2.5 h-2.5" />}
                  {Math.abs(monthVariation).toFixed(0)}%
                </div>
              )}
            </div>
            <p className="text-[9px] sm:text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest leading-tight">
              {kpi.title}
            </p>
            <h4 className="text-base sm:text-xl font-black text-slate-900 dark:text-white mt-1 leading-tight">
              {kpi.value}
            </h4>
            <p className="text-[9px] sm:text-xs text-slate-400 dark:text-slate-500 mt-1 font-medium leading-tight">
              {kpi.subtitle}
            </p>
          </div>
        ))}
      </div>

      {/* ── 2. Revenue chart + Pie chart ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">

        {/* Revenue Trend – full width on mobile */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-100 dark:border-slate-700 shadow-soft dark:shadow-soft-dark">
          <div className="mb-4 sm:mb-6">
            <h3 className="text-base sm:text-xl font-display font-bold text-slate-900 dark:text-slate-100">
              Performance Commerciale
            </h3>
            <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm mt-0.5">
              CA sur les 30 derniers jours
            </p>
          </div>
          <div className="h-[220px] sm:h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesTrend}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={themeColors.grid} />
                <XAxis
                  dataKey="date"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: themeColors.text, fontSize: 9 }}
                  tickFormatter={(val) => new Date(val).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
                  interval="preserveStartEnd"
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: themeColors.text, fontSize: 9 }}
                  tickFormatter={(val) => `${val} DT`}
                  width={55}
                />
                <Tooltip
                  contentStyle={{ backgroundColor: themeColors.tooltipBg, borderRadius: '12px', border: `1px solid ${themeColors.tooltipBorder}`, fontSize: '12px' }}
                  formatter={(val) => [`${val.toFixed(2)} DT`, 'Revenu']}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#3B82F6"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#colorRevenue)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pie – Ventes par Catégorie */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-100 dark:border-slate-700 shadow-soft dark:shadow-soft-dark flex flex-col">
          <div className="mb-2">
            <h3 className="text-base sm:text-xl font-display font-bold text-slate-900 dark:text-slate-100">
              Ventes par Catégorie
            </h3>
            <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm mt-0.5">
              Répartition du CA par rayon
            </p>
          </div>

          {revenueByCategory && revenueByCategory.length > 0 ? (
            <>
              <div className="h-[200px] sm:h-[240px] w-full flex-shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={revenueByCategory}
                      innerRadius="45%"
                      outerRadius="65%"
                      paddingAngle={4}
                      dataKey="revenue"
                      nameKey="nom"
                    >
                      {revenueByCategory.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val) => `${val.toFixed(2)} DT`} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              {/* Custom legend – wraps on mobile */}
              <PieLegend data={revenueByCategory} />
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-slate-400 dark:text-slate-600 text-sm italic">
              Aucune donnée disponible
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardAnalytics;
