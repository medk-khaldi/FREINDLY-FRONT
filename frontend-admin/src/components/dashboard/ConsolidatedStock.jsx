import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CubeIcon, ExclamationTriangleIcon, FolderIcon, TagIcon, ChevronDownIcon, ChevronRightIcon, XCircleIcon } from '@heroicons/react/24/solid';
import SearchBar from '../common/SearchBar';
import Modal from '../common/Modal';
import FilterModal from '../common/FilterModal';
import SmartSearch from '../common/SmartSearch';
import { getProductCode, getFormattedProductCode } from '../../utils/productCodeUtils';
import { getStocksConsolides } from '../../services/stockConsolideService';
import ProductCodeBadge from '../common/ProductCodeBadge';
import { getImageUrl } from '../../utils/imageUtils';
import { SquaresPlusIcon, ListBulletIcon, ChevronUpIcon, PencilIcon } from '@heroicons/react/24/outline';
import StockModal from './StockModal';
import { formatIdBadge } from '../../utils/idFormatter';


function CategoryFilterMenu({ categories, selectedCategory, onSelectCategory }) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeL1, setActiveL1] = useState(null);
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

  useEffect(() => {
    if (isOpen && categoryTree.length > 0 && !activeL1) {
      setActiveL1(categoryTree[0]);
    }
  }, [isOpen, categoryTree, activeL1]);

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
        className="flex items-center gap-2 px-3 py-2 sm:px-4 text-xs sm:text-sm font-medium rounded-lg bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-300 border border-gray-200 dark:border-slate-600 hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors w-full sm:w-auto"
      >
        <FolderIcon className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-500 shrink-0" />
        <span className="truncate max-w-[120px] sm:max-w-[150px]">{selectedCatName}</span>
        <ChevronDownIcon className="w-4 h-4 text-gray-400 shrink-0 ml-auto sm:ml-0" />
      </button>

      {isOpen && (
        <>
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[998] sm:hidden" onClick={() => setIsOpen(false)} />
        <div className="fixed inset-x-3 top-auto bottom-3 sm:absolute sm:inset-auto sm:top-full sm:right-0 sm:mt-1 sm:bottom-auto w-auto sm:w-[800px] bg-white dark:bg-slate-800 rounded-xl shadow-2xl border border-gray-100 dark:border-slate-700 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200 flex flex-col sm:flex-row min-h-[50vh] sm:min-h-[400px] max-h-[80vh] sm:max-h-none z-[999]">
          <div className="flex sm:hidden items-center justify-between p-3 border-b border-gray-100 dark:border-slate-700 bg-white dark:bg-slate-800">
            <span className="font-bold text-sm text-gray-800 dark:text-slate-200">Filtrer par catégorie</span>
            <button onClick={() => setIsOpen(false)} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-700 text-gray-400 hover:text-gray-600 transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
          <div className="w-full sm:w-64 bg-slate-50 dark:bg-slate-900 border-b sm:border-b-0 sm:border-r border-gray-100 dark:border-slate-700 flex flex-col max-h-[40vh] sm:max-h-none overflow-y-auto">
            <div
              className={`p-3 border-b border-gray-100 dark:border-slate-700 font-bold text-sm cursor-pointer hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-colors flex items-center gap-2 ${selectedCategory === 'all' ? 'text-indigo-600' : 'text-gray-800 dark:text-slate-200'}`}
              onClick={() => { onSelectCategory('all'); setIsOpen(false); }}
            >
              <CubeIcon className="w-4 h-4 text-indigo-500" />
              Toutes les catégories
            </div>
            <div
              className={`p-3 border-b border-gray-100 dark:border-slate-700 font-bold text-sm cursor-pointer hover:bg-orange-50 dark:hover:bg-orange-900/30 transition-colors flex items-center gap-2 ${selectedCategory === 'none' ? 'bg-orange-50 dark:bg-orange-900/30 text-orange-600' : 'text-gray-800 dark:text-slate-200'}`}
              onClick={() => { onSelectCategory('none'); setIsOpen(false); }}
            >
              <XCircleIcon className="w-4 h-4 text-orange-500" />
              Produits sans catégorie
            </div>
            <ul className="flex-1 overflow-y-auto py-2 custom-scrollbar">
              {categoryTree.map((cat) => (
                <li key={cat._id}>
                  <div
                    className={`flex items-center justify-between px-4 py-2.5 cursor-pointer text-sm font-medium transition-colors ${activeL1?._id === cat._id ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm border-l-2 border-indigo-600' : 'text-gray-600 dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-slate-800 border-l-2 border-transparent'}`}
                    onMouseEnter={() => setActiveL1(cat)}
                    onClick={() => {
                      if (window.innerWidth < 640 && cat.subcategories && cat.subcategories.length > 0) {
                        setActiveL1(cat);
                        const contentArea = document.getElementById('category-content-area');
                        if (contentArea) contentArea.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      } else {
                        onSelectCategory(cat._id);
                        setIsOpen(false);
                      }
                    }}
                  >
                    <span>{cat.nom}</span>
                    {cat.subcategories && cat.subcategories.length > 0 && (
                      <ChevronRightIcon className="w-4 h-4" />
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <div id="category-content-area" className="flex-1 p-4 sm:p-6 bg-white dark:bg-slate-800 overflow-y-auto max-h-[50vh] sm:max-h-[500px] custom-scrollbar">
            {activeL1 ? (
              <div className="flex flex-col space-y-6">
                <div className="sm:hidden">
                  <button
                    onClick={() => { onSelectCategory(activeL1._id); setIsOpen(false); }}
                    className="w-full flex items-center justify-between p-3.5 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400 rounded-xl font-bold text-sm border border-indigo-100 dark:border-indigo-800/50"
                  >
                    <div className="flex items-center gap-2">
                      <CubeIcon className="w-4 h-4" />
                      <span>Voir tout dans {activeL1.nom}</span>
                    </div>
                    <ChevronRightIcon className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 sm:gap-y-6">
                {activeL1.subcategories && activeL1.subcategories.length > 0 ? (
                  activeL1.subcategories.map((l2) => (
                    <div key={l2._id} className="space-y-3">
                      <div
                        className="font-bold text-sm text-gray-900 dark:text-white border-b border-gray-100 dark:border-slate-700 pb-2 cursor-pointer hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                        onClick={() => { onSelectCategory(l2._id); setIsOpen(false); }}
                      >
                        {l2.nom}
                      </div>
                      <ul className="space-y-2">
                        {l2.subcategories && l2.subcategories.map((l3) => (
                          <li key={l3._id}>
                            <div
                              className="text-sm text-gray-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer flex items-center gap-2 group transition-colors"
                              onClick={() => { onSelectCategory(l3._id); setIsOpen(false); }}
                            >
                              <span className="w-1 h-1 bg-gray-300 dark:bg-slate-600 rounded-full group-hover:bg-indigo-600 transition-colors"></span>
                              {l3.nom}
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))
                ) : (
                  <div className="col-span-2 flex flex-col items-center justify-center text-gray-400 py-12">
                    <FolderIcon className="w-12 h-12 mb-3 text-gray-200 dark:text-slate-700" />
                    <p className="text-sm italic">Aucune sous-catégorie</p>
                  </div>
                )}
              </div>
            </div>
            ) : (
              <div className="flex h-full items-center justify-center text-gray-400 text-sm italic">
                Survolez un rayon pour voir ses détails
              </div>
            )}
          </div>
        </div>
        </>
      )}
    </div>
  );
}

/**
 * ConsolidatedStock Component (Updated)
 * 
 * Utilise le nouveau modèle StockConsolide pour une gestion globale
 * du stock par produit avec réservations, retours et disponibilité.
 */
const ConsolidatedStock = ({ 
  products = [], 
  categories = [], 
  marques = [], 
  unites = [], 
  lots = [],
  stocks = [],
  onAdd,
  onEdit,
  hideHeader = false 
}) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [stocksConsolides, setStocksConsolides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isTableView, setIsTableView] = useState(() => {
    const saved = localStorage.getItem('consolidated_stock_view_mode');
    return saved !== null ? JSON.parse(saved) : true;
  });
  const [showAddModal, setShowAddModal] = useState(false);
  const [showAuditModal, setShowAuditModal] = useState(false);
  const [selectedAuditProduct, setSelectedAuditProduct] = useState(null);
  const [editingStock, setEditingStock] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [auditLimit, setAuditLimit] = useState(5);

  const handleOpenAuditModal = (product) => {
    setSelectedAuditProduct(product);
    setShowAuditModal(true);
    setAuditLimit(5);
  };

  const handleCloseAuditModal = () => {
    setShowAuditModal(false);
    setSelectedAuditProduct(null);
    setAuditLimit(5);
  };

  const handleCloseEditModal = () => {
    setShowEditModal(false);
    setEditingStock(null);
  };

  const handleEditSubmit = async (stockData) => {
    if (editingStock && onEdit) {
      await onEdit(editingStock._id, stockData);
      handleCloseEditModal();
    }
  };


  const handleSetView = (view) => {
    setIsTableView(view);
    localStorage.setItem('consolidated_stock_view_mode', JSON.stringify(view));
  };

  // Lire les filtres depuis l'URL
  const searchTerm = searchParams.get('q') || '';
  const filterStatus = searchParams.get('statut') || 'all';
  const filterMarque = searchParams.get('marque') || '';
  const filterCategorie = searchParams.get('categorie') || '';
  const filterUnite = searchParams.get('unite') || '';
  const filterMarketplace = searchParams.get('visible') || 'all';
  const page = parseInt(searchParams.get('page') || '1', 10);
  const itemsPerPage = 20;

  // Helper pour mettre à jour l'URL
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

  const setSearchTerm = (val) => updateParams({ q: val, page: '1' });
  const setPage = (val) => updateParams({ page: val.toString() });

  // États temporaires (pour le modal uniquement)
  const [tempFilterStatus, setTempFilterStatus] = useState('all');
  const [tempFilterMarque, setTempFilterMarque] = useState('');
  const [tempFilterCategorie, setTempFilterCategorie] = useState('');
  const [tempFilterUnite, setTempFilterUnite] = useState('');
  const [tempFilterMarketplace, setTempFilterMarketplace] = useState('all');

  const hasActiveFilters = filterStatus !== 'all' || filterMarque || filterCategorie || filterUnite || filterMarketplace !== 'all';

  // Charger les stocks consolidés
  const loadStocksConsolides = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getStocksConsolides();
      setStocksConsolides(data);
    } catch (err) {
      setError('Erreur lors du chargement des stocks consolidés: ' + err.message);
      console.error('Erreur loadStocksConsolides:', err);
    } finally {
      setLoading(false);
    }
  };

  // Charger les données au montage
  useEffect(() => {
    loadStocksConsolides();
  }, []);

  const handleOpenFilter = () => {
    setTempFilterStatus(filterStatus);
    setTempFilterMarque(filterMarque);
    setTempFilterCategorie(filterCategorie);
    setTempFilterUnite(filterUnite);
    setTempFilterMarketplace(filterMarketplace);
    setShowFilterModal(true);
  };

  const handleApplyFilters = () => {
    updateParams({
      statut: tempFilterStatus,
      marque: tempFilterMarque,
      categorie: tempFilterCategorie,
      unite: tempFilterUnite,
      visible: tempFilterMarketplace,
      page: '1'
    });
    setShowFilterModal(false);
  };

  const handleResetFilters = () => {
    setTempFilterStatus('all');
    setTempFilterMarque('');
    setTempFilterCategorie('');
    setTempFilterUnite('');
    setTempFilterMarketplace('all');
  };

  const handleClearAllFilters = () => {
    setSearchParams({}, { replace: true });
  };

  const handleOpenAddModal = () => {
    setShowAddModal(true);
  };

  const handleCloseAddModal = () => {
    setShowAddModal(false);
  };

  const handleAddSubmit = async (data) => {
    if (onAdd) {
      await onAdd(data);
      // Recharger les données après ajout
      loadStocksConsolides();
    }
    setShowAddModal(false);
  };

  const getStockStatus = (stock) => {
    // Force numeric coercion to avoid null/undefined comparison bugs
    // (in JS: null <= 0 is true, but null === 0 is false — causes wrong classification)
    const disponible = Number(stock.quantite_disponible) || 0;
    const entreeTotal = Number(stock.quantite_entree_totale) || 0;
    const seuil = Number(stock.produit?.seuil_minimum) || 0;

    // Nouveau : Si aucune entrée n'a jamais été faite, c'est un produit jamais mis en stock
    if (entreeTotal === 0) {
      return {
        label: 'Nouveau',
        color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 border-blue-200 dark:border-blue-800/50',
        icon: '🆕',
        key: 'new'
      };
    }

    if (disponible === 0) {
      return { label: 'Rupture', color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300 border-red-200 dark:border-red-800/50', icon: '🚫', key: 'rupture' };
    } else if (seuil > 0 && disponible <= seuil) {
      return { label: 'Alerte', color: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300 border-orange-200 dark:border-orange-800/50', icon: '⚠️', key: 'alert' };
    } else {
      return { label: 'Normal', color: 'bg-green-100 text-green-700 dark:bg-emerald-900/30 dark:text-emerald-300 border-green-200 dark:border-emerald-800/50', icon: '✓', key: 'normal' };
    }
  };

  const filteredStocks = useMemo(() => {
    return stocksConsolides.filter(stock => {
      const productCode = getProductCode(stock.produit);
      const formattedCode = getFormattedProductCode(stock.produit);
      const matchesSearch =
        stock.produit?.nom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        productCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        formattedCode.toLowerCase().includes(searchTerm.toLowerCase());

      const status = getStockStatus(stock);
      // Use the explicit key for matching instead of label string comparison
      const matchesStatus =
        filterStatus === 'all' || filterStatus === status.key;

      const matchesMarque = !filterMarque || stock.produit?.marque?._id === filterMarque;
      
      const matchesCategorie = (() => {
        if (!filterCategorie || filterCategorie === 'all') return true;
        if (filterCategorie === 'none') return !stock.produit?.categorie;
        
        // Match exact category or any of its subcategories (if we want deep match)
        // But for now let's stick to exact match or implement recursive check if needed
        // The user said "exactly like product page", product page usually does exact ID match from the menu
        return stock.produit?.categorie?._id === filterCategorie;
      })();

      const matchesUnite = !filterUnite || stock.produit?.unite?._id === filterUnite;
      const isVisible = stock.produit?.visibleMarketplace !== false;
      const matchesMarketplace = filterMarketplace === 'all' || 
        (filterMarketplace === 'visible' ? isVisible : !isVisible);

      return matchesSearch && matchesStatus && matchesMarque && matchesCategorie && matchesUnite && matchesMarketplace;
    });
  }, [stocksConsolides, searchTerm, filterStatus, filterMarque, filterCategorie, filterUnite, filterMarketplace]);

  const totalPages = Math.ceil(filteredStocks.length / itemsPerPage);
  const paginatedStocks = filteredStocks.slice((page - 1) * itemsPerPage, page * itemsPerPage);

  // Calculate global stats using getStockStatus to guarantee consistency with filters
  let newProducts = 0;
  let outOfStockProducts = 0;
  let alertProducts = 0;
  let normalProducts = 0;

  stocksConsolides.forEach(stock => {
    const status = getStockStatus(stock);
    switch (status.key) {
      case 'new': newProducts++; break;
      case 'rupture': outOfStockProducts++; break;
      case 'alert': alertProducts++; break;
      case 'normal': normalProducts++; break;
      default: break;
    }
  });

  const totalProducts = stocksConsolides.length;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 dark:border-blue-400 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-slate-400 transition-colors">Chargement des stocks consolidés...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 dark:bg-rose-900/20 border border-red-200 dark:border-rose-800/50 rounded-lg p-6 transition-colors">
        <div className="flex items-center">
          <ExclamationTriangleIcon className="w-6 h-6 text-red-600 dark:text-rose-400 mr-3" />
          <div>
            <h3 className="text-red-800 dark:text-rose-300 font-medium transition-colors">Erreur de chargement</h3>
            <p className="text-red-600 dark:text-rose-400 text-sm mt-1 transition-colors">{error}</p>
          </div>
        </div>
        <button
          onClick={loadStocksConsolides}
          className="mt-4 px-4 py-2 bg-red-600 dark:bg-rose-600 text-white rounded-lg hover:bg-red-700 dark:hover:bg-rose-700 transition-colors shadow-sm font-medium"
        >
          Réessayer
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header Section - Premium Design */}
      {!hideHeader && (
        <div className="relative mb-6 sm:mb-10 p-4 sm:p-7 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/50 shadow-soft overflow-hidden transition-all">
          {/* Decorative subtle background accents */}
          <div className="absolute top-0 right-0 -mt-6 -mr-6 h-32 w-32 bg-brand-500/5 dark:bg-brand-400/10 rounded-full blur-3xl"></div>
          <div className="absolute bottom-0 left-0 -mb-6 -ml-6 h-24 w-24 bg-emerald-500/5 dark:bg-emerald-400/10 rounded-full blur-2xl"></div>

          <div className="relative flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div className="flex items-center gap-5">
              <div className="h-14 w-14 bg-brand-50 dark:bg-brand-900/30 rounded-2xl flex items-center justify-center text-brand-600 dark:text-brand-400 border border-brand-100 dark:border-brand-800/50 shadow-sm ring-8 ring-brand-500/5 transition-transform hover:scale-105">
                <CubeIcon className="w-7 h-7 sm:w-8 sm:h-8" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl md:text-4xl font-display font-bold text-slate-900 dark:text-white tracking-tight leading-tight transition-colors">
                  Stock Consolidé par Produit
                </h1>
                <p className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 font-black uppercase tracking-[0.2em] mt-1 transition-colors">
                  Administration des Stocks
                </p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                onClick={handleOpenAddModal}
                className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 bg-brand-600 hover:bg-brand-700 text-white rounded-xl shadow-lg shadow-brand-200 dark:shadow-none transition-all duration-200 font-bold group"
              >
                <span className="text-xl group-hover:rotate-90 transition-transform duration-300">+</span>
                Ajouter Stock
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Global Stats – clickable filter cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 p-1 mb-4">
        {/* Total Products – click to clear filter */}
        <button
          onClick={() => updateParams({ statut: 'all', page: '1' })}
          className={`text-left bg-white dark:bg-slate-800 shadow-soft dark:shadow-soft-dark rounded-2xl border p-3 sm:p-5 transition-all hover:shadow-md group ${filterStatus === 'all' ? 'border-indigo-400 dark:border-indigo-500 ring-2 ring-indigo-200 dark:ring-indigo-800' : 'border-slate-100 dark:border-slate-700'
            }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="space-y-0.5 sm:space-y-1 min-w-0">
              <p className="text-[9px] sm:text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest pl-0.5 leading-tight">Total Produits</p>
              <p className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 transition-colors">{totalProducts}</p>
            </div>
            <div className="h-9 w-9 sm:h-12 sm:w-12 bg-indigo-50 dark:bg-indigo-900/20 rounded-xl flex items-center justify-center border border-indigo-100 dark:border-indigo-800/50 transition-transform group-hover:scale-110 shadow-sm shadow-indigo-500/10 shrink-0">
              <CubeIcon className="w-5 h-5 sm:w-6 sm:h-6 text-indigo-600 dark:text-indigo-400 drop-shadow-sm" />
            </div>
          </div>
          <div className="mt-3 sm:mt-4">
            <div className="flex-1 h-1 sm:h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
              <div className="h-full bg-indigo-500 transition-all duration-500" style={{ width: '100%' }} />
            </div>
          </div>
        </button>

        {/* Normal Stock */}
        <button
          onClick={() => updateParams({ statut: filterStatus === 'normal' ? 'all' : 'normal', page: '1' })}
          className={`text-left bg-white dark:bg-slate-800 shadow-soft dark:shadow-soft-dark rounded-2xl border p-3 sm:p-5 transition-all hover:shadow-md group ${filterStatus === 'normal' ? 'border-emerald-400 dark:border-emerald-500 ring-2 ring-emerald-200 dark:ring-emerald-800' : 'border-slate-100 dark:border-slate-700'
            }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="space-y-0.5 sm:space-y-1 min-w-0">
              <p className="text-[9px] sm:text-[10px] font-black text-emerald-500 uppercase tracking-widest pl-0.5 leading-tight">Stock Normal</p>
              <p className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">{normalProducts}</p>
            </div>
            <div className="h-9 w-9 sm:h-12 sm:w-12 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl flex items-center justify-center border border-emerald-100 dark:border-emerald-800/50 transition-transform group-hover:scale-110 shrink-0">
              <svg className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-600 dark:text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
          <div className="mt-3 sm:mt-4 flex items-center gap-2">
            <div className="flex-1 h-1 sm:h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
              <div className="h-full bg-emerald-500 transition-all duration-500" style={{ width: totalProducts > 0 ? `${(normalProducts / totalProducts) * 100}%` : '0%' }} />
            </div>
            <span className="text-[9px] sm:text-[10px] font-bold text-slate-400">{totalProducts > 0 ? Math.round((normalProducts / totalProducts) * 100) : 0}%</span>
          </div>
        </button>

        {/* Alert Stock */}
        <button
          onClick={() => updateParams({ statut: filterStatus === 'alert' ? 'all' : 'alert', page: '1' })}
          className={`text-left bg-white dark:bg-slate-800 shadow-soft dark:shadow-soft-dark rounded-2xl border p-3 sm:p-5 transition-all hover:shadow-md group ${filterStatus === 'alert' ? 'border-orange-400 dark:border-orange-500 ring-2 ring-orange-200 dark:ring-orange-800' : 'border-slate-100 dark:border-slate-700'
            }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="space-y-0.5 sm:space-y-1 min-w-0">
              <p className="text-[9px] sm:text-[10px] font-black text-orange-500 uppercase tracking-widest pl-0.5 leading-tight">Stock en Alerte</p>
              <p className="text-xl sm:text-2xl font-bold text-orange-600 dark:text-orange-400">{alertProducts}</p>
            </div>
            <div className="h-9 w-9 sm:h-12 sm:w-12 bg-orange-50 dark:bg-orange-900/20 rounded-xl flex items-center justify-center border border-orange-100 dark:border-orange-800/50 transition-transform group-hover:scale-110 shrink-0">
              <ExclamationTriangleIcon className="w-5 h-5 sm:w-6 sm:h-6 text-orange-600 dark:text-orange-400" />
            </div>
          </div>
          <div className="mt-3 sm:mt-4 flex items-center gap-2">
            <div className="flex-1 h-1 sm:h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
              <div className="h-full bg-orange-500 transition-all duration-500" style={{ width: totalProducts > 0 ? `${(alertProducts / totalProducts) * 100}%` : '0%' }} />
            </div>
            <span className="text-[9px] sm:text-[10px] font-bold text-slate-400">{totalProducts > 0 ? Math.round((alertProducts / totalProducts) * 100) : 0}%</span>
          </div>
        </button>

        {/* Out of Stock */}
        <button
          onClick={() => updateParams({ statut: filterStatus === 'rupture' ? 'all' : 'rupture', page: '1' })}
          className={`text-left bg-white dark:bg-slate-800 shadow-soft dark:shadow-soft-dark rounded-2xl border p-3 sm:p-5 transition-all hover:shadow-md group ${filterStatus === 'rupture' ? 'border-rose-400 dark:border-rose-500 ring-2 ring-rose-200 dark:ring-rose-800' : 'border-slate-100 dark:border-slate-700'
            }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="space-y-0.5 sm:space-y-1 min-w-0">
              <p className="text-[9px] sm:text-[10px] font-black text-rose-500 uppercase tracking-widest pl-0.5 leading-tight">Rupture de Stock</p>
              <p className="text-xl sm:text-2xl font-bold text-rose-600 dark:text-rose-400">{outOfStockProducts}</p>
            </div>
            <div className="h-9 w-9 sm:h-12 sm:w-12 bg-rose-50 dark:bg-rose-900/20 rounded-xl flex items-center justify-center border border-rose-100 dark:border-rose-800/50 transition-transform group-hover:scale-110 shrink-0">
              <svg className="w-5 h-5 sm:w-6 sm:h-6 text-rose-600 dark:text-rose-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
              </svg>
            </div>
          </div>
          <div className="mt-3 sm:mt-4 flex items-center gap-2">
            <div className="flex-1 h-1 sm:h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
              <div className="h-full bg-rose-500 transition-all duration-500" style={{ width: totalProducts > 0 ? `${(outOfStockProducts / totalProducts) * 100}%` : '0%' }} />
            </div>
            <span className="text-[9px] sm:text-[10px] font-bold text-slate-400">{totalProducts > 0 ? Math.round((outOfStockProducts / totalProducts) * 100) : 0}%</span>
          </div>
        </button>

        {/* New Products */}
        <button
          onClick={() => updateParams({ statut: filterStatus === 'new' ? 'all' : 'new', page: '1' })}
          className={`text-left bg-white dark:bg-slate-800 shadow-soft dark:shadow-soft-dark rounded-2xl border p-3 sm:p-5 transition-all hover:shadow-md group ${filterStatus === 'new' ? 'border-blue-400 dark:border-blue-500 ring-2 ring-blue-200 dark:ring-blue-800' : 'border-slate-100 dark:border-slate-700'
            }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="space-y-0.5 sm:space-y-1 min-w-0">
              <p className="text-[9px] sm:text-[10px] font-black text-blue-500 uppercase tracking-widest pl-0.5 leading-tight">Nouveaux Produits</p>
              <p className="text-xl sm:text-2xl font-bold text-blue-600 dark:text-blue-400">{newProducts}</p>
            </div>
            <div className="h-9 w-9 sm:h-12 sm:w-12 bg-blue-50 dark:bg-blue-900/20 rounded-xl flex items-center justify-center border border-blue-100 dark:border-blue-800/50 transition-transform group-hover:scale-110 shrink-0">
              <span className="text-xl sm:text-2xl">🆕</span>
            </div>
          </div>
          <div className="mt-3 sm:mt-4 flex items-center gap-2">
            <div className="flex-1 h-1 sm:h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
              <div className="h-full bg-blue-500 transition-all duration-500" style={{ width: totalProducts > 0 ? `${(newProducts / totalProducts) * 100}%` : '0%' }} />
            </div>
            <span className="text-[9px] sm:text-[10px] font-bold text-slate-400">{totalProducts > 0 ? Math.round((newProducts / totalProducts) * 100) : 0}%</span>
          </div>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-slate-800 shadow-soft dark:shadow-soft-dark rounded-2xl border border-slate-100 dark:border-slate-700 p-4 sm:p-6 transition-colors">
        {/* Active filter chip – clearly visible on mobile */}
        {filterStatus !== 'all' && (
          <div className="mb-3 flex items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${filterStatus === 'alert' ? 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-900/20 dark:text-orange-300 dark:border-orange-800' :
                filterStatus === 'rupture' ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-900/20 dark:text-rose-300 dark:border-rose-800' :
                  filterStatus === 'new' ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-800' :
                    'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-300 dark:border-emerald-800'
              }`}>
              🔍 Filtre actif :
              <span className="font-black">
                {filterStatus === 'alert' ? 'En Alerte' :
                  filterStatus === 'rupture' ? 'Rupture' :
                    filterStatus === 'new' ? 'Nouveaux' : 'Normal'}
              </span>
              <span className="ml-1 font-black">({filteredStocks.length})</span>
            </span>
            <button
              onClick={() => updateParams({ statut: 'all', page: '1' })}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors text-xs font-bold underline"
            >
              Effacer
            </button>
          </div>
        )}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <SearchBar
              value={searchTerm}
              onChange={setSearchTerm}
              placeholder="Rechercher par nom ou code produit..."
            />
          </div>
          <CategoryFilterMenu 
            categories={categories}
            selectedCategory={filterCategorie || 'all'}
            onSelectCategory={(val) => updateParams({ categorie: val, page: '1' })}
          />
          <button
            onClick={handleOpenFilter}
            className={`flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors shadow-sm ${hasActiveFilters
              ? 'bg-brand-600 text-white hover:bg-brand-700'
              : 'bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-600'
              }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
            </svg>
            Filtres
            {hasActiveFilters && (
              <span className="ml-1.5 px-2 py-0.5 text-xs bg-white text-brand-700 rounded-full font-bold shadow-sm">
                {[filterStatus !== 'all', filterMarque, filterCategorie, filterUnite, filterMarketplace !== 'all'].filter(Boolean).length}
              </span>
            )}
          </button>
          {(hasActiveFilters || searchTerm) && (
            <button
              onClick={handleClearAllFilters}
              className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 shadow-sm rounded-lg transition-colors"
            >
              Réinitialiser
            </button>
          )}

          {/* View Toggle - Hidden on Mobile */}
          <div className="hidden md:flex bg-gray-100 dark:bg-slate-700 rounded-xl p-1 border border-slate-200 dark:border-slate-600">
            <button
              onClick={() => handleSetView(false)}
              className={`p-1.5 rounded-lg transition-all ${!isTableView ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`}
              title="Vue Cartes"
            >
              <SquaresPlusIcon className="w-5 h-5" />
            </button>
            <button
              onClick={() => handleSetView(true)}
              className={`p-1.5 rounded-lg transition-all ${isTableView ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`}
              title="Vue Tableau"
            >
              <ListBulletIcon className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Modal de filtrage */}
      <FilterModal
        isOpen={showFilterModal}
        onClose={() => setShowFilterModal(false)}
        onApply={handleApplyFilters}
        onReset={handleResetFilters}
        title="Filtrer les produits"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2 transition-colors">Statut</label>
            <select
              value={tempFilterStatus}
              onChange={(e) => setTempFilterStatus(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 transition-colors"
            >
              <option value="all">Tous les statuts</option>
              <option value="normal">Normal uniquement</option>
              <option value="alert">Alertes uniquement</option>
              <option value="rupture">Ruptures uniquement</option>
              <option value="new">Nouveaux produits</option>
            </select>
          </div>

          <div>
            <SmartSearch
              label="Marque"
              value={tempFilterMarque}
              onChange={(value) => setTempFilterMarque(value || '')}
              options={marques || []}
              placeholder="Rechercher une marque..."
              allowCreate={false}
            />
          </div>

          <div>
            <SmartSearch
              label="Catégorie"
              value={tempFilterCategorie}
              onChange={(value) => setTempFilterCategorie(value || '')}
              options={categories || []}
              placeholder="Rechercher une catégorie..."
              allowCreate={false}
            />
          </div>

          <div>
            <SmartSearch
              label="Unité"
              value={tempFilterUnite}
              onChange={(value) => setTempFilterUnite(value || '')}
              options={unites || []}
              placeholder="Rechercher une unité..."
              allowCreate={false}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2 transition-colors">Visibilité Marketplace</label>
            <select
              value={tempFilterMarketplace}
              onChange={(e) => setTempFilterMarketplace(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 transition-colors"
            >
              <option value="all">Tous les produits</option>
              <option value="visible">Visible sur Marketplace</option>
              <option value="hidden">Masqué du Marketplace</option>
            </select>
          </div>
        </div>
      </FilterModal>

      {/* Stock List Content */}
      <div className="bg-white dark:bg-slate-800 shadow-soft dark:shadow-soft-dark rounded-2xl overflow-hidden border border-slate-100 dark:border-slate-700 transition-colors">

        {/* Mobile: always cards. Desktop: cards or table based on toggle */}
        <div className={`${isTableView ? 'block md:hidden' : 'block'} p-4 bg-slate-50/50 dark:bg-slate-900/10`}>
          {/* Card View */}
          <div className={`grid grid-cols-1 ${!isTableView ? 'md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' : ''} gap-4`}>
            {paginatedStocks.length > 0 ? paginatedStocks.map((stock) => {
              const status = getStockStatus(stock);
              const disponible = stock.quantite_disponible || 0;

              return (
                <div key={`card-${stock.produit?._id || stock._id}`} className="dashboard-card p-5 space-y-4 hover:shadow-xl transition-all duration-300 group border-l-4 border-l-blue-500">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 bg-blue-50 dark:bg-blue-900/30 rounded-lg flex items-center justify-center border border-blue-100 dark:border-blue-800/50 overflow-hidden shrink-0">
                        {stock.produit?.image ? (
                          <img
                            src={getImageUrl(stock.produit.image)}
                            alt={stock.produit.nom}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src = 'https://via.placeholder.com/150?text=' + (stock.produit?.nom?.charAt(0) || 'P');
                            }}
                          />
                        ) : (
                          <span className="text-blue-600 dark:text-blue-400 font-bold text-lg">
                            {stock.produit?.nom?.charAt(0) || '?'}
                          </span>
                        )}
                      </div>
                      <div className="space-y-0.5">
                        <span className={`px-2 py-0.5 inline-flex items-center text-[10px] font-bold rounded-md border shadow-sm ${status.color}`}>
                          {status.label}
                        </span>
                        <div className="mt-1">
                          <ProductCodeBadge produit={stock.produit} size="xs" />
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">Disponible</p>
                      <p className={`text-2xl font-black leading-none mt-1 ${disponible === 0 ? 'text-red-600 dark:text-red-400' :
                        disponible <= (stock.produit?.seuil_minimum || 0) ? 'text-orange-600 dark:text-orange-400' :
                          'text-emerald-600 dark:text-emerald-400'}`}>
                        {disponible}
                      </p>
                      <p className="text-[10px] text-slate-500 font-bold uppercase mt-1 tracking-tighter">unités</p>
                    </div>
                  </div>

                  <div className="py-3 border-y border-slate-100 dark:border-slate-700/50">
                    <p className="text-base font-bold text-slate-900 dark:text-white line-clamp-1" title={stock.produit?.nom}>
                      {stock.produit?.nom || 'N/A'}
                    </p>
                    <div className="grid grid-cols-2 gap-2 mt-3">
                      <div className="bg-slate-50 dark:bg-slate-900/50 p-2 rounded-lg border border-slate-100 dark:border-slate-700/50">
                        <p className="text-[10px] font-bold text-slate-400 uppercase">Total Entrée</p>
                        <p className="text-sm font-bold text-slate-700 dark:text-slate-200">{stock.quantite_entree_totale || 0}</p>
                      </div>
                      <div className="bg-red-50/50 dark:bg-red-900/10 p-2 rounded-lg border border-red-100/50 dark:border-red-900/30">
                        <p className="text-[10px] font-bold text-red-400 uppercase">Réservé</p>
                        <p className="text-sm font-bold text-red-600 dark:text-red-400">{stock.quantite_reservee || 0}</p>
                      </div>
                    </div>
                    {stock.quantite_retournee > 0 && (
                      <div className="mt-2 flex items-center gap-2 px-2 py-1 bg-blue-50/50 dark:bg-blue-900/10 border border-blue-100/50 dark:border-blue-900/30 rounded-lg">
                        <span className="text-[10px] font-bold text-blue-500 uppercase">Retourné:</span>
                        <span className="text-xs font-bold text-blue-600 dark:text-blue-400">{stock.quantite_retournee}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-end pt-1">
                    <button
                      onClick={() => handleOpenAuditModal(stock)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold transition-all rounded-lg border shadow-sm text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-900/30 hover:bg-blue-100 dark:hover:bg-blue-800 border border-blue-200 dark:border-blue-800"
                    >
                      <PencilIcon className="w-3.5 h-3.5" />
                      Modifier
                    </button>
                  </div>
                </div>
              );
            }) : (
              <div className="col-span-full py-16 flex flex-col items-center justify-center text-slate-400">
                <CubeIcon className="w-12 h-12 mb-3 opacity-20" />
                <p className="font-medium">Aucun stock consolidé trouvé</p>
              </div>
            )}
          </div>
        </div>

        {/* Desktop Table View */}
        <div className={`${isTableView ? 'hidden md:block' : 'hidden'} overflow-x-auto custom-scrollbar transition-colors`}>
          <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-700 transition-colors">
            <thead className="bg-slate-50 dark:bg-slate-900/50">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Produit
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Stock Total
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider hidden md:table-cell">
                  Réservé
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider hidden lg:table-cell">
                  Retourné
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Disponible
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider hidden lg:table-cell">
                  Seuil Min
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider hidden md:table-cell min-w-[150px]">
                  Statut
                </th>
                <th className="sticky right-0 z-20 px-6 py-4 text-right text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider bg-slate-50 dark:bg-slate-900 shadow-[-8px_0_12px_-4px_rgba(0,0,0,0.05)]">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-slate-800 divide-y divide-slate-100 dark:divide-slate-700">
              {paginatedStocks.length > 0 ? paginatedStocks.map((stock) => {
                const status = getStockStatus(stock);
                const pourcentageReserve = stock.quantite_totale > 0
                  ? ((stock.quantite_reservee / stock.quantite_totale) * 100).toFixed(1)
                  : 0;

                return (
                  <React.Fragment key={stock.produit?._id || stock._id}>
                    <tr className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors duration-150 group">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="h-10 w-10 rounded-lg flex items-center justify-center mr-4 overflow-hidden bg-slate-100 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 shadow-sm transition-transform group-hover:scale-105">
                          {stock.produit?.image ? (
                            <img
                              src={getImageUrl(stock.produit.image)}
                              alt={stock.produit?.nom || 'Produit'}
                              className="h-full w-full object-cover"
                              onError={(e) => {
                                e.target.style.display = 'none';
                                e.target.nextSibling.style.display = 'flex';
                              }}
                            />
                          ) : null}
                          <div
                            className="h-full w-full bg-indigo-50 dark:bg-indigo-900/30 flex items-center justify-center"
                            style={{ display: stock.produit?.image ? 'none' : 'flex' }}
                          >
                            <span className="text-indigo-600 dark:text-indigo-400 font-bold text-sm">
                              {stock.produit?.nom?.charAt(0).toUpperCase() || '?'}
                            </span>
                          </div>
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate max-w-[150px] md:max-w-[250px]" title={stock.produit?.nom || 'N/A'}>
                            {stock.produit?.nom || 'N/A'}
                          </div>
                          <div className="md:hidden flex flex-wrap gap-x-2 gap-y-0.5 mt-1">
                            <span className="text-[10px] text-red-600 dark:text-red-400 font-medium">Rés: {stock.quantite_reservee}</span>
                            <span className="text-[10px] text-blue-600 dark:text-blue-400 font-medium lg:hidden">Ret: {stock.quantite_retournee}</span>
                            <span className="text-[10px] text-orange-600 dark:text-orange-400 font-medium lg:hidden">Min: {stock.produit?.seuil_minimum || 0}</span>
                          </div>
                          <div className="mt-1 flex items-center gap-2">
                            <ProductCodeBadge produit={stock.produit} size="xs" />
                            <span className="md:hidden px-1.5 py-0.5 inline-flex items-center text-[10px] font-semibold rounded-md border shadow-sm bg-slate-50 dark:bg-slate-700 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-600">
                              {status.label}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-bold text-slate-900 dark:text-slate-100">{stock.quantite_totale}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">unités</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap hidden md:table-cell">
                      <div className="text-sm font-semibold text-red-600 dark:text-red-400">{stock.quantite_reservee}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">{pourcentageReserve}%</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap hidden lg:table-cell">
                      <div className="text-sm font-semibold text-blue-600 dark:text-blue-400">{stock.quantite_retournee}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className={`text-sm font-bold ${stock.quantite_disponible === 0 ? 'text-red-600 dark:text-red-400' :
                        stock.quantite_disponible <= (stock.produit?.seuil_minimum || 0) ? 'text-orange-600 dark:text-orange-400' :
                          'text-emerald-600 dark:text-emerald-400'
                        }`}>
                        {stock.quantite_disponible}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap hidden lg:table-cell">
                      <div className="text-sm text-slate-600 dark:text-slate-400 font-medium">{stock.produit?.seuil_minimum || 0}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap hidden md:table-cell min-w-[150px]">
                      <span className={`px-2.5 py-1 inline-flex items-center text-xs font-semibold rounded-lg border shadow-sm ${status.color}`}>
                        <span className="mr-1.5">{status.icon}</span>
                        {status.label}
                      </span>
                    </td>
                    <td className="sticky right-0 z-10 px-6 py-4 whitespace-nowrap text-right text-sm font-medium bg-white dark:bg-slate-800 group-hover:bg-slate-50 dark:group-hover:bg-slate-700/50 shadow-[-8px_0_12px_-4px_rgba(0,0,0,0.05)] transition-colors">
                      <button
                        onClick={() => handleOpenAuditModal(stock)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium transition-all shadow-sm rounded-lg border text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-900/30 hover:bg-blue-100 dark:hover:bg-blue-800 border border-blue-200 dark:border-blue-800"
                        title="Modifier le stock"
                      >
                        <PencilIcon className="w-4 h-4" />
                        Modifier
                      </button>
                    </td>
                  </tr>
                </React.Fragment>
              );
              }) : (
                <tr>
                  <td colSpan="8" className="px-6 py-16 text-center">
                    <div className="flex flex-col items-center">
                      <svg className="h-16 w-16 text-slate-200 dark:text-slate-700 mb-4 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                      </svg>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 transition-colors">Aucun stock disponible</h3>
                      <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 font-medium transition-colors">
                        {searchTerm || filterStatus !== 'all'
                          ? 'Aucun résultat ne correspond à votre recherche.'
                          : 'Il n\'y a actuellement aucun stock enregistré.'}
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {filteredStocks.length > 0 && (
          <div className="px-6 py-4 bg-slate-50 dark:bg-slate-900/30 border-t border-slate-100 dark:border-slate-700 flex flex-col md:flex-row items-center justify-between gap-4 transition-colors">
            <p className="text-sm text-slate-600 dark:text-slate-400 order-2 md:order-1">
              Affichage de {paginatedStocks.length} produit{paginatedStocks.length > 1 ? 's' : ''} sur {filteredStocks.length}
            </p>

            {totalPages > 1 && (
              <div className="flex items-center gap-2 order-1 md:order-2">
                <button
                  onClick={() => setPage(Math.max(1, page - 1))}
                  disabled={page === 1}
                  className="px-3 py-1.5 text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-sm font-semibold text-slate-700 dark:text-slate-300"
                >
                  ← Préc.
                </button>
                <div className="flex items-center gap-1">
                  <span className="text-sm font-bold text-slate-700 dark:text-slate-200 px-2 min-w-[3rem] text-center">
                    Page {page} / {totalPages}
                  </span>
                </div>
                <button
                  onClick={() => setPage(Math.min(totalPages, page + 1))}
                  disabled={page === totalPages}
                  className="px-3 py-1.5 text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-sm font-semibold text-slate-700 dark:text-slate-300"
                >
                  Suiv. →
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <Modal
        isOpen={showAuditModal}
        onClose={handleCloseAuditModal}
        title={`Historique des Stocks - ${selectedAuditProduct?.produit?.nom}`}
        size="2xl"
      >
        {(() => {
          const productStocks = stocks
            .filter(s => {
              const sId = s.produit?._id || s.produit;
              const pId = selectedAuditProduct?.produit?._id || selectedAuditProduct?.produit;
              return String(sId) === String(pId);
            })
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

          return (
            <div className="space-y-6">
              <div className="flex items-center gap-4 p-4 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-100 dark:border-slate-700">
                <div className="h-12 w-12 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 overflow-hidden flex items-center justify-center shrink-0">
                  {selectedAuditProduct?.produit?.image ? (
                    <img src={getImageUrl(selectedAuditProduct.produit.image)} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <span className="text-indigo-600 font-bold text-xl">{selectedAuditProduct?.produit?.nom?.charAt(0)}</span>
                  )}
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white">{selectedAuditProduct?.produit?.nom}</h3>
                  <p className="text-xs text-slate-500 font-medium">{selectedAuditProduct?.produit?.marque?.nom} • {selectedAuditProduct?.produit?.categorie?.nom}</p>
                </div>
              </div>

              <div className="overflow-x-auto bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm custom-scrollbar">
                <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-700">
                  <thead className="bg-slate-50 dark:bg-slate-900/50">
                    <tr>
                      <th className="px-4 py-3 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">ID Stock</th>
                      <th className="px-4 py-3 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">Quantité</th>
                      <th className="px-4 py-3 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">Lots / Unités</th>
                      <th className="px-4 py-3 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">Date d'ajout</th>
                      <th className="px-4 py-3 text-right text-[10px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                    {productStocks.slice(0, auditLimit).map(stockEntry => (
                      <tr key={stockEntry._id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="font-mono text-xs font-bold text-slate-600 dark:text-slate-400">
                            {formatIdBadge(stockEntry, 'stock')}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="text-sm font-bold text-slate-900 dark:text-white">{stockEntry.quantite}</span>
                          <span className="text-xs text-slate-500 ml-1">unités</span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {stockEntry.dernier_lot_info ? (
                            <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/30 px-2 py-0.5 rounded-md border border-emerald-100 dark:border-emerald-800">
                              {stockEntry.dernier_lot_info.nombre_lots} {stockEntry.dernier_lot_info.nom_lot}
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-400 font-medium italic">Unités seules</span>
                          )}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="text-[11px] text-slate-500 font-medium">
                            {new Date(stockEntry.createdAt).toLocaleString()}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-right">
                          <button
                            onClick={() => {
                              setEditingStock({ ...stockEntry, produit: selectedAuditProduct.produit });
                              setShowEditModal(true);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 rounded-lg hover:bg-amber-100 dark:hover:bg-amber-900/40 border border-amber-100 dark:border-amber-900/30 shadow-sm transition-all active:scale-95"
                          >
                            <PencilIcon className="w-3.5 h-3.5" />
                            Modifier
                          </button>
                        </td>
                      </tr>
                    ))}
                    {productStocks.length === 0 && (
                      <tr>
                        <td colSpan="5" className="px-4 py-12 text-center text-slate-400 text-sm italic">
                          Aucun historique de stock trouvé pour ce produit.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              {productStocks.length > auditLimit && (
                <div className="text-center mt-2">
                  <button
                    onClick={() => setAuditLimit(productStocks.length)}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-bold text-brand-600 hover:text-brand-700 dark:text-brand-400 dark:hover:text-brand-300 transition-all rounded-xl hover:bg-gray-50 dark:hover:bg-slate-700/50 border border-slate-200 dark:border-slate-700 shadow-sm active:scale-95"
                  >
                    Voir plus d'historique ({productStocks.length - auditLimit} restants)
                  </button>
                </div>
              )}
            </div>
          );
        })()}
      </Modal>

      <StockModal
        isOpen={showAddModal}
        onClose={handleCloseAddModal}
        onSubmit={handleAddSubmit}
        products={products}
      />

      <StockModal
        isOpen={showEditModal}
        onClose={handleCloseEditModal}
        onSubmit={handleEditSubmit}
        editingStock={editingStock}
        products={products}
      />
    </div>
  );
};

export default ConsolidatedStock;