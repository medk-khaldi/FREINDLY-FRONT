import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { 
  CubeIcon, 
  FolderIcon, 
  ChevronDownIcon, 
  XCircleIcon,
  CalendarIcon,
  ArrowPathIcon,
  ChartBarIcon,
  CurrencyDollarIcon,
  ArrowTrendingUpIcon
} from '@heroicons/react/24/solid';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';
import SearchBar from '../common/SearchBar';
import { getImageUrl } from '../../utils/imageUtils';
import { getStockAnalysis } from '../../services/stockService';
import { useTheme } from '../../contexts/ThemeContext';

/**
 * Composant de Menu de Filtrage par Catégorie (Hiérarchique)
 */
function CategoryFilterMenu({ categories, selectedCategory, onSelectCategory }) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef(null);
  let timeoutId = useRef(null);

  const categoryTree = useMemo(() => {
    const buildTree = (cats, parentId = null) => {
      return cats
        .filter(cat => {
          const catParentId = cat.parent?._id || cat.parent;
          return catParentId === parentId;
        })
        .map(cat => ({
          ...cat,
          subcategories: buildTree(cats, cat._id)
        }));
    };
    return buildTree(categories);
  }, [categories]);

  const handleMouseEnter = () => {
    clearTimeout(timeoutId.current);
    setIsOpen(true);
  };

  const handleMouseLeave = () => {
    timeoutId.current = setTimeout(() => {
      setIsOpen(false);
    }, 150);
  };

  const selectedCatName = useMemo(() => {
    if (selectedCategory === 'all') return 'Toutes les catégories';
    if (selectedCategory === 'none') return 'Sans catégorie';
    const cat = categories.find(c => c._id === selectedCategory);
    return cat ? cat.nom : 'Catégorie inconnue';
  }, [selectedCategory, categories]);

  return (
    <div
      className="relative z-30"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      ref={menuRef}
    >
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-4 py-2.5 text-sm font-bold rounded-xl bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-brand-500 dark:hover:border-brand-400 shadow-sm transition-all min-w-[200px]"
      >
        <FolderIcon className="w-5 h-5 text-brand-500 shrink-0" />
        <span className="truncate flex-1 text-left">{selectedCatName}</span>
        <ChevronDownIcon className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-[300px] bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-100 dark:border-slate-700 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200 z-[100]">
          <div className="max-h-[400px] overflow-y-auto p-2 space-y-1">
            <button
              onClick={() => { onSelectCategory('all'); setIsOpen(false); }}
              className={`w-full flex items-center gap-3 p-3 rounded-xl text-sm font-bold transition-colors ${selectedCategory === 'all' ? 'bg-brand-50 dark:bg-brand-900/20 text-brand-600 dark:text-brand-400' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700'}`}
            >
              <CubeIcon className="w-4 h-4" /> Toutes les catégories
            </button>
            <div className="h-px bg-slate-100 dark:bg-slate-700 my-1" />
            {categoryTree.map(cat => (
              <div key={cat._id} className="space-y-1">
                <button
                  onClick={() => { onSelectCategory(cat._id); setIsOpen(false); }}
                  className={`w-full flex items-center gap-3 p-3 rounded-xl text-sm font-bold transition-colors ${selectedCategory === cat._id ? 'bg-brand-50 dark:bg-brand-900/20 text-brand-600 dark:text-brand-400' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700'}`}
                >
                  {cat.nom}
                </button>
                {cat.subcategories.map(sub => (
                  <button
                    key={sub._id}
                    onClick={() => { onSelectCategory(sub._id); setIsOpen(false); }}
                    className={`w-full flex items-center gap-3 p-3 pl-8 rounded-xl text-xs font-bold transition-colors ${selectedCategory === sub._id ? 'bg-brand-50 dark:bg-brand-900/20 text-brand-600 dark:text-brand-400' : 'text-slate-500 dark:text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-700'}`}
                  >
                    • {sub.nom}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const StockManagement = ({ categories }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isDark } = useTheme();

  // États pour la pagination
  const page = parseInt(searchParams.get('page') || '1', 10);
  const itemsPerPage = 15;

  // Helper pour mettre à jour l'URL (utilisé pour la pagination et recherche)
  const updateParams = (updates) => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      Object.entries(updates).forEach(([k, v]) => {
        if (!v || v === 'all') next.delete(k);
        else next.set(k, v);
      });
      return next;
    }, { replace: true });
  };

  const setPage = (val) => updateParams({ page: val.toString() });

  // États pour les filtres
  const [dateRange, setDateRange] = useState('month');
  const [dateDebut, setDateDebut] = useState('');
  const [dateFin, setDateFin] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortOrder, setSortOrder] = useState('none'); // 'none' | 'gain_asc' | 'gain_desc'

  const sortOptions = [
    { id: 'none', label: 'Tri par défaut', icon: <ArrowPathIcon className="w-4 h-4" /> },
    { id: 'gain_desc', label: 'Gain Décroissant', icon: <ArrowTrendingUpIcon className="w-4 h-4 text-emerald-500" /> },
    { id: 'gain_asc', label: 'Gain Croissant', icon: <ArrowTrendingUpIcon className="w-4 h-4 text-red-500 rotate-180" /> }
  ];

  // États pour les données
  const [analysisData, setAnalysisData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState(null);

  // Initialisation des dates
  useEffect(() => {
    const today = new Date();
    const end = today.toISOString().split('T')[0];
    let start = '';

    if (dateRange === 'today') {
      start = end;
    } else if (dateRange === 'week') {
      const lastWeek = new Date();
      lastWeek.setDate(today.getDate() - 7);
      start = lastWeek.toISOString().split('T')[0];
    } else if (dateRange === 'month') {
      const lastMonth = new Date();
      lastMonth.setDate(today.getDate() - 30);
      start = lastMonth.toISOString().split('T')[0];
    }

    if (dateRange !== 'custom') {
      setDateDebut(start);
      setDateFin(end);
    }
  }, [dateRange]);

  // Chargement des données
  const fetchAnalysis = async () => {
    try {
      setLoading(true);
      const data = await getStockAnalysis(dateDebut, dateFin, selectedCategory);
      setAnalysisData(data);
      if (data.length > 0 && !selectedProduct) {
        // Optionnel : sélectionner le premier produit par défaut
        // setSelectedProduct(data[0]);
      }
    } catch (err) {
      console.error("Erreur chargement analyse:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (dateDebut && dateFin) {
      fetchAnalysis();
    }
  }, [dateDebut, dateFin, selectedCategory]);

  // Filtrage local par recherche et tri
  const filteredData = useMemo(() => {
    let data = [...analysisData]; // Copie pour éviter mutation
    
    // 1. Filtrage recherche
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      data = data.filter(p => 
        p.nom.toLowerCase().includes(term) || 
        p.marque?.toLowerCase().includes(term) ||
        p.code?.toLowerCase().includes(term)
      );
    }

    // 2. Tri par gain
    if (sortOrder === 'gain_asc') {
      data.sort((a, b) => a.gain - b.gain);
    } else if (sortOrder === 'gain_desc') {
      data.sort((a, b) => b.gain - a.gain);
    }

    return data;
  }, [analysisData, searchTerm, sortOrder]);

  // Pagination
  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const paginatedData = filteredData.slice((page - 1) * itemsPerPage, page * itemsPerPage);

  const handleSearch = (val) => {
    setSearchTerm(val);
    updateParams({ page: '1' });
  };

  const handleCategoryChange = (val) => {
    setSelectedCategory(val);
    updateParams({ page: '1' });
  };

  const themeColors = {
    text: isDark ? '#94A3B8' : '#64748B',
    grid: isDark ? '#334155' : '#F1F5F9',
    tooltipBg: isDark ? '#1E293B' : '#FFFFFF',
    tooltipBorder: isDark ? '#334155' : '#E2E8F0'
  };

  return (
    <div className="space-y-6 animate-fade-in pb-20">
      {/* Header Premium */}
      <div className="relative p-6 sm:p-8 rounded-[2rem] bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 shadow-soft overflow-hidden">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 h-40 w-40 bg-brand-500/10 rounded-full blur-3xl"></div>
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              Analytique & Gains
            </h2>
            <p className="text-slate-500 dark:text-slate-400 font-medium mt-1">
              Suivez les performances, les gains et les flux de vos produits.
            </p>
          </div>
          <button 
            onClick={fetchAnalysis}
            className="flex items-center gap-2 px-5 py-3 bg-brand-500 hover:bg-brand-600 text-white rounded-2xl font-bold shadow-lg shadow-brand-500/20 transition-all active:scale-95"
          >
            <ArrowPathIcon className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
            Actualiser
          </button>
        </div>
      </div>

      {/* Barre de Filtres */}
      <div className="bg-white dark:bg-slate-800 p-4 sm:p-6 rounded-[2rem] border border-slate-100 dark:border-slate-700 shadow-soft flex flex-col lg:flex-row gap-4 items-end sm:items-center justify-between transition-colors">
        <div className="flex flex-wrap items-center gap-4 w-full lg:w-auto">
          {/* Recherche */}
          <div className="w-full sm:w-64">
            <SearchBar 
              value={searchTerm}
              onChange={handleSearch}
              placeholder="Rechercher un produit..."
            />
          </div>

          {/* Filtre Catégorie */}
          <CategoryFilterMenu 
            categories={categories}
            selectedCategory={selectedCategory}
            onSelectCategory={handleCategoryChange}
          />

          {/* Tri par Gain */}
          <div className="relative group">
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="appearance-none pl-10 pr-10 py-2.5 text-sm font-bold rounded-xl bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-brand-500 dark:hover:border-brand-400 shadow-sm transition-all outline-none cursor-pointer min-w-[180px]"
            >
              {sortOptions.map(opt => (
                <option key={opt.id} value={opt.id}>{opt.label}</option>
              ))}
            </select>
            <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
              <ChartBarIcon className="w-5 h-5 text-brand-500" />
            </div>
            <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
              <ChevronDownIcon className="w-4 h-4 text-slate-400" />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto justify-end">
          {/* Sélecteur de période rapide */}
          <div className="flex bg-slate-100 dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
            {[
              { id: 'today', label: "Aujourd'hui" },
              { id: 'week', label: "Semaine" },
              { id: 'month', label: "Mois" },
              { id: 'custom', label: "Perso" }
            ].map(range => (
              <button
                key={range.id}
                onClick={() => setDateRange(range.id)}
                className={`px-4 py-1.5 text-xs font-black rounded-lg transition-all ${dateRange === range.id ? 'bg-white dark:bg-slate-800 text-brand-600 dark:text-brand-400 shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
              >
                {range.label}
              </button>
            ))}
          </div>

          {/* Dates Personnalisées */}
          {dateRange === 'custom' && (
            <div className="flex items-center gap-2 animate-in fade-in slide-in-from-right-2 duration-300">
              <input 
                type="date" 
                value={dateDebut}
                onChange={(e) => setDateDebut(e.target.value)}
                className="px-3 py-2 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-brand-500 outline-none"
              />
              <span className="text-slate-400 font-bold">→</span>
              <input 
                type="date" 
                value={dateFin}
                onChange={(e) => setDateFin(e.target.value)}
                className="px-3 py-2 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-brand-500 outline-none"
              />
            </div>
          )}
        </div>
      </div>

      {/* Tableau Analytique */}
      <div className="bg-white dark:bg-slate-800 rounded-[2rem] border border-slate-100 dark:border-slate-700 shadow-soft overflow-hidden transition-colors">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 dark:bg-slate-900/30">
                <th className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Produit</th>
                <th className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Qté In</th>
                <th className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Qté Out</th>
                <th className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">P.A Moyen</th>
                <th className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">P.Vente</th>
                <th className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Gain</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
              {loading ? (
                [1,2,3,4,5].map(i => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan="6" className="px-6 py-8"><div className="h-4 bg-slate-100 dark:bg-slate-700 rounded-full w-full opacity-50"></div></td>
                  </tr>
                ))
              ) : paginatedData.length > 0 ? paginatedData.map((item) => (
                <tr 
                  key={item._id} 
                  onClick={() => setSelectedProduct(item)}
                  className={`group cursor-pointer transition-all duration-200 ${selectedProduct?._id === item._id ? 'bg-brand-50/50 dark:bg-brand-900/10 ring-1 ring-inset ring-brand-500/20' : 'hover:bg-slate-50/80 dark:hover:bg-slate-700/30'}`}
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 overflow-hidden flex-shrink-0">
                        <img 
                          src={getImageUrl(item.image)} 
                          alt={item.nom} 
                          className="w-full h-full object-cover transition-transform group-hover:scale-110"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-black text-slate-900 dark:text-white truncate">{item.nom}</p>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tight">{item.marque} • {item.categorie}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className="px-3 py-1.5 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 rounded-lg text-sm font-black">
                      +{item.quantite_in}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className="px-3 py-1.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-lg text-sm font-black">
                      -{item.quantite_out}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right text-base font-black text-slate-700 dark:text-slate-200">
                    {item.prix_achat.toFixed(2)} <span className="text-[10px] text-slate-400">DT</span>
                  </td>
                  <td className="px-6 py-4 text-right text-base font-black text-slate-700 dark:text-slate-200">
                    {item.prix_vente.toFixed(2)} <span className="text-[10px] text-slate-400">DT</span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <p className={`text-base font-black ${item.gain >= 0 ? 'text-brand-600 dark:text-brand-400' : 'text-red-500'}`}>
                      {item.gain.toFixed(2)} <span className="text-[11px]">DT</span>
                    </p>
                    <p className="text-[9px] text-slate-400 font-bold uppercase tracking-tighter">marge brute</p>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan="6" className="px-6 py-20 text-center text-slate-400 italic">
                    <CubeIcon className="w-12 h-12 mx-auto mb-3 opacity-20" />
                    Aucune donnée pour cette période/catégorie
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination UI */}
        {filteredData.length > 0 && (
          <div className="px-6 py-4 bg-slate-50 dark:bg-slate-900/30 border-t border-slate-100 dark:border-slate-700 flex flex-col md:flex-row items-center justify-between gap-4 transition-colors">
            <p className="text-sm text-slate-600 dark:text-slate-400 order-2 md:order-1 transition-colors font-medium">
              Affichage de <span className="font-black text-slate-900 dark:text-white">{paginatedData.length}</span> produit{paginatedData.length > 1 ? 's' : ''} sur <span className="font-black text-slate-900 dark:text-white">{filteredData.length}</span>
            </p>

            {totalPages > 1 && (
              <div className="flex items-center gap-2 order-1 md:order-2">
                <button
                  onClick={() => setPage(Math.max(1, page - 1))}
                  disabled={page === 1}
                  className="px-4 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl disabled:opacity-40 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all shadow-sm font-bold active:scale-95"
                >
                  ← Précédent
                </button>
                <div className="flex items-center gap-1">
                  <span className="text-sm font-black text-slate-700 dark:text-slate-300 px-4 min-w-[3.5rem] text-center bg-white dark:bg-slate-800 py-2 rounded-xl border border-slate-200 dark:border-slate-700">
                    {page} / {totalPages}
                  </span>
                </div>
                <button
                  onClick={() => setPage(Math.min(totalPages, page + 1))}
                  disabled={page === totalPages}
                  className="px-4 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl disabled:opacity-40 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all shadow-sm font-bold active:scale-95"
                >
                  Suivant →
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Section Graphiques */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Courbe 1: Quantités */}
        <div className="bg-white dark:bg-slate-800 rounded-[2rem] border border-slate-100 dark:border-slate-700 shadow-soft p-6 transition-colors">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                <ChartBarIcon className="w-5 h-5 text-blue-500" />
                Quantité Vendue par Temps
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest mt-1">
                {selectedProduct ? selectedProduct.nom : 'SÉLECTIONNEZ UN PRODUIT'}
              </p>
            </div>
          </div>
          <div className="h-[300px] w-full">
            {selectedProduct ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={selectedProduct.daily_data}>
                  <defs>
                    <linearGradient id="colorQte" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={themeColors.grid} />
                  <XAxis 
                    dataKey="date" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: themeColors.text, fontSize: 10, fontWeight: 700 }}
                    tickFormatter={(val) => new Date(val).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}
                  />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: themeColors.text, fontSize: 10, fontWeight: 700 }} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: themeColors.tooltipBg, borderRadius: '16px', border: `1px solid ${themeColors.tooltipBorder}`, boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    itemStyle={{ fontWeight: 800, fontSize: '12px' }}
                    labelStyle={{ fontWeight: 900, marginBottom: '4px', color: '#94A3B8' }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="qte_out" 
                    stroke="#3B82F6" 
                    strokeWidth={4} 
                    fillOpacity={1} 
                    fill="url(#colorQte)" 
                    animationDuration={1500}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-300 dark:text-slate-600 gap-3 italic">
                <div className="w-16 h-16 rounded-full border-4 border-dashed border-slate-200 dark:border-slate-700 flex items-center justify-center">
                  <ChartBarIcon className="w-8 h-8 opacity-20" />
                </div>
                Cliquez sur un produit pour voir l'évolution
              </div>
            )}
          </div>
        </div>

        {/* Courbe 2: Revenu */}
        <div className="bg-white dark:bg-slate-800 rounded-[2rem] border border-slate-100 dark:border-slate-700 shadow-soft p-6 transition-colors">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                <CurrencyDollarIcon className="w-5 h-5 text-brand-500" />
                Chiffre d'Affaires par Temps (DT)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest mt-1">
                {selectedProduct ? selectedProduct.nom : 'SÉLECTIONNEZ UN PRODUIT'}
              </p>
            </div>
            {selectedProduct && (
              <div className="bg-brand-50 dark:bg-brand-900/20 px-3 py-1 rounded-lg border border-brand-100 dark:border-brand-800 flex items-center gap-1.5 animate-in zoom-in-90 duration-500">
                <ArrowTrendingUpIcon className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                <span className="text-xs font-black text-brand-600 dark:text-brand-400">CA Croissant</span>
              </div>
            )}
          </div>
          <div className="h-[300px] w-full">
            {selectedProduct ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={selectedProduct.daily_data}>
                  <defs>
                    <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={themeColors.grid} />
                  <XAxis 
                    dataKey="date" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: themeColors.text, fontSize: 10, fontWeight: 700 }}
                    tickFormatter={(val) => new Date(val).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}
                  />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: themeColors.text, fontSize: 10, fontWeight: 700 }} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: themeColors.tooltipBg, borderRadius: '16px', border: `1px solid ${themeColors.tooltipBorder}`, boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    itemStyle={{ fontWeight: 800, fontSize: '12px' }}
                    labelStyle={{ fontWeight: 900, marginBottom: '4px', color: '#94A3B8' }}
                    formatter={(val) => [`${val.toFixed(2)} DT`, 'CA']}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="revenue" 
                    stroke="#10B981" 
                    strokeWidth={4} 
                    fillOpacity={1} 
                    fill="url(#colorRev)" 
                    animationDuration={1500}
                    animationBegin={300}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-300 dark:text-slate-600 gap-3 italic">
                <div className="w-16 h-16 rounded-full border-4 border-dashed border-slate-200 dark:border-slate-700 flex items-center justify-center">
                  <CurrencyDollarIcon className="w-8 h-8 opacity-20" />
                </div>
                Sélectionnez un produit dans le tableau en haut
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default StockManagement;
