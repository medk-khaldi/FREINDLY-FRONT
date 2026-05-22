import React, { useMemo } from 'react';
import { 
  PieChart, 
  Pie, 
  Cell, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import { useTheme } from '../../contexts/ThemeContext';

const StatistiquesCurves = ({ orders = [], voyages = [] }) => {
  const { isDark } = useTheme();
  
  const textColor = isDark ? '#94A3B8' : '#64748B';
  const gridColor = isDark ? '#334155' : '#E2E8F0';
  const tooltipBg = isDark ? '#1E293B' : '#FFFFFF';
  const tooltipBorder = isDark ? '#334155' : '#F1F5F9';
  // Préparation des données pour les Commandes (Donut)
  const orderStats = useMemo(() => [
    { name: 'Livrée', value: orders.filter(o => o.statut?.toLowerCase() === 'livree').length, color: '#10B981' }, 
    { name: 'En livraison', value: orders.filter(o => o.statut?.toLowerCase() === 'en_livraison').length, color: '#A855F7' },
    { name: 'Préparée', value: orders.filter(o => o.statut?.toLowerCase() === 'preparee').length, color: '#6366F1' },
    { name: 'En cours', value: orders.filter(o => o.statut?.toLowerCase() === 'en_cours').length, color: '#3B82F6' },
    { name: 'En attente', value: orders.filter(o => o.statut?.toLowerCase() === 'en_attente').length, color: '#F59E0B' },
    { name: 'Annulée', value: orders.filter(o => o.statut?.toLowerCase() === 'annulee').length, color: '#EF4444' },
  ].filter(item => item.value > 0), [orders]);

  // Préparation des données pour les Voyages (Donut)
  const voyageStats = useMemo(() => [
    { name: 'Terminé', value: voyages.filter(v => v.statut === 'TERMINE').length, color: '#10B981' },
    { name: 'En cours', value: voyages.filter(v => v.statut === 'EN_COURS').length, color: '#3B82F6' },
    { name: 'En attente', value: voyages.filter(v => v.statut === 'EN_ATTENTE').length, color: '#F59E0B' },
    { name: 'Annulé', value: voyages.filter(v => v.statut === 'ANNULE').length, color: '#EF4444' },
  ].filter(item => item.value > 0), [voyages]);

  // Données pour la courbe de tendance (7 derniers jours)
  const trendData = useMemo(() => {
    const data = [];
    const today = new Date();
    
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(today.getDate() - i);
      const dateStr = d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' });
      
      const count = orders.filter(o => {
        const orderDate = new Date(o.createdAt || o.date_commande);
        return orderDate.toLocaleDateString() === d.toLocaleDateString();
      }).length;
      
      data.push({ name: dateStr, orders: count });
    }
    return data;
  }, [orders]);

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white dark:bg-slate-800 p-4 border border-slate-100 dark:border-slate-700 shadow-xl rounded-2xl">
          <p className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-2 border-b border-slate-50 dark:border-slate-700 pb-1">{label || payload[0].name}</p>
          <div className="space-y-2">
            {payload.map((entry, index) => {
              const label = entry.name === 'orders' ? 'COMMANDES' : entry.name;
              
              return (
                <div key={index} className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color || entry.payload?.color }}></div>
                    <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">
                      {label}
                    </p>
                  </div>
                  <p className="text-sm font-black text-slate-900 dark:text-white">
                    {entry.value}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-8 my-8">
      {/* Distribution Section (Roundish charts) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Donut - Status des Commandes */}
        <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-soft dark:shadow-soft-dark border border-slate-100 dark:border-slate-700 p-8 transition-all hover:shadow-xl group">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-xl font-display font-bold text-slate-900 dark:text-slate-100 tracking-tight">Distribution des Commandes</h3>
              <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Répartition par statut</p>
            </div>
            <div className="h-10 w-10 bg-brand-50 dark:bg-brand-900/30 rounded-xl flex items-center justify-center text-brand-600 dark:text-brand-400 border border-brand-100 dark:border-brand-800 group-hover:scale-110 transition-transform">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z" />
              </svg>
            </div>
          </div>

          <div className="h-[300px] w-full flex items-center justify-center">
            {orderStats.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={orderStats}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={100}
                    paddingAngle={10}
                    dataKey="value"
                    stroke="none"
                    animationDuration={1500}
                  >
                    {orderStats.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                  <Legend 
                    verticalAlign="bottom" 
                    height={36} 
                    iconType="circle"
                    formatter={(value) => <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{value}</span>}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center">
                <p className="text-slate-400 italic">Pas assez de données</p>
              </div>
            )}
          </div>
        </div>

        {/* Donut - Status des Voyages */}
        <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-soft dark:shadow-soft-dark border border-slate-100 dark:border-slate-700 p-8 transition-all hover:shadow-xl group">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-xl font-display font-bold text-slate-900 dark:text-slate-100 tracking-tight">Activité des Voyages</h3>
              <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">État actuel de la flotte</p>
            </div>
            <div className="h-10 w-10 bg-emerald-50 dark:bg-emerald-900/30 rounded-xl flex items-center justify-center text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-800 group-hover:scale-110 transition-transform">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
          </div>

          <div className="h-[300px] w-full flex items-center justify-center">
            {voyageStats.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={voyageStats}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={100}
                    paddingAngle={10}
                    dataKey="value"
                    stroke="none"
                    animationDuration={1500}
                  >
                    {voyageStats.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                  <Legend 
                    verticalAlign="bottom" 
                    height={36} 
                    iconType="circle"
                    formatter={(value) => <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{value}</span>}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center">
                <p className="text-slate-400 italic">En attente de voyages</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Trend Section (Actual "curves") */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-soft dark:shadow-soft-dark border border-slate-100 dark:border-slate-700 p-8 transition-all hover:shadow-xl group">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h3 className="text-xl font-display font-bold text-slate-900 dark:text-slate-100 tracking-tight">Tendance de l'Activité</h3>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Nombre de nouvelles commandes (7 derniers jours)</p>
          </div>
          <div className="h-10 w-10 bg-blue-50 dark:bg-blue-900/30 rounded-xl flex items-center justify-center text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-800 group-hover:scale-110 transition-transform">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
            </svg>
          </div>
        </div>

        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={trendData}>
              <defs>
                <linearGradient id="colorOrders" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
              <XAxis 
                dataKey="name" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: textColor, fontSize: 12, fontWeight: 600 }}
                dy={10}
              />
              <YAxis 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: textColor, fontSize: 12, fontWeight: 600 }}
              />
              <Tooltip 
                contentStyle={{ backgroundColor: tooltipBg, borderColor: tooltipBorder }}
                itemStyle={{ color: textColor }}
                content={<CustomTooltip />} 
              />
              <Area 
                type="monotone" 
                dataKey="orders" 
                stroke="#3B82F6" 
                strokeWidth={4}
                fillOpacity={1} 
                fill="url(#colorOrders)" 
                animationDuration={2000}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default StatistiquesCurves;
