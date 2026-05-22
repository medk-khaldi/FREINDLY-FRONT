import React, { useState, useEffect, useMemo, useRef } from 'react';
import BarcodeScanner from '../common/BarcodeScanner';
import PhotoCapturer from '../common/PhotoCapturer';
import { createPortal } from 'react-dom';
import { FolderIcon, TagIcon, CubeIcon, ChevronDownIcon, ChevronRightIcon, XCircleIcon, EyeIcon, EyeSlashIcon, ShoppingBagIcon } from '@heroicons/react/24/solid';
import SearchBar from '../common/SearchBar';
import Modal from '../common/Modal';
import FilterModal from '../common/FilterModal';
import SmartSearch from '../common/SmartSearch';

import { getProductCode, getFormattedProductCode } from '../../utils/productCodeUtils';
import ProductCodeBadge from '../common/ProductCodeBadge';

import { getImageUrl } from '../../utils/imageUtils';
import CategoryManager from './CategoryManager';
import CategoryLotManager from './CategoryLotManager';
import FormatLotManager from './FormatLotManager';
import { SquaresPlusIcon, ListBulletIcon, PencilSquareIcon, TrashIcon, ArchiveBoxArrowDownIcon } from '@heroicons/react/24/outline';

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
        {/* Mobile backdrop overlay */}
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[998] sm:hidden" onClick={() => setIsOpen(false)} />
        <div className="fixed inset-x-3 top-auto bottom-3 sm:absolute sm:inset-auto sm:top-full sm:right-0 sm:mt-1 sm:bottom-auto w-auto sm:w-[800px] bg-white dark:bg-slate-800 rounded-xl shadow-2xl border border-gray-100 dark:border-slate-700 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200 flex flex-col sm:flex-row min-h-[50vh] sm:min-h-[400px] max-h-[80vh] sm:max-h-none z-[999]">
          {/* Mobile close header */}
          <div className="flex sm:hidden items-center justify-between p-3 border-b border-gray-100 dark:border-slate-700 bg-white dark:bg-slate-800">
            <span className="font-bold text-sm text-gray-800 dark:text-slate-200">Filtrer par catégorie</span>
            <button onClick={() => setIsOpen(false)} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-700 text-gray-400 hover:text-gray-600 dark:hover:text-slate-200 transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
          {/* Sidebar L1 */}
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
                    className={`flex items-center justify-between px-4 py-2.5 cursor-pointer text-sm font-medium transition-colors ${activeL1?._id === cat._id ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm border-l-2 border-indigo-600' : 'text-gray-600 dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-slate-700 border-l-2 border-transparent'}`}
                    onMouseEnter={() => setActiveL1(cat)}
                    onClick={() => {
                      if (window.innerWidth < 640 && cat.subcategories && cat.subcategories.length > 0) {
                        setActiveL1(cat);
                        // Optional: Scroll down to the content area on mobile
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

          {/* Content L2 & L3 */}
          <div id="category-content-area" className="flex-1 p-4 sm:p-6 bg-white dark:bg-slate-800 overflow-y-auto max-h-[50vh] sm:max-h-[500px] custom-scrollbar">
            {activeL1 ? (
              <div className="flex flex-col space-y-6">
                {/* Mobile only: Option to select the main category itself if it has children */}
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
 * 🆕 Helper pour trouver un item (catégorie, marque, etc.) par son nom
 */
const findMatchingItem = (name, list) => {
  if (!name || !list) return null;
  const normalizedSearch = name.trim().toLowerCase();
  return list.find(item =>
    item.nom?.toLowerCase() === normalizedSearch ||
    item.label?.toLowerCase() === normalizedSearch ||
    (item.symbole && item.symbole.toLowerCase() === normalizedSearch)
  );
};

/**
 * 🆕 Analyse intelligente d'une chaîne de caractères (ex: "1.5L" ou "500gr")
 */
const parseQuantityAndUnit = (input) => {
  if (!input) return null;
  // On cherche un nombre suivi d'une unité n'importe où dans la chaîne
  const match = input.match(/([0-9.,]+)\s*(l|ml|cl|g|kg|gr|pcs|pièce|u|unité)/i);
  if (!match) return null;

  let volume = match[1].replace(',', '.');
  let unitStr = match[2].toLowerCase();

  // Normalisation des unités courantes
  if (unitStr === 'l') unitStr = 'litre';
  if (unitStr === 'ml') unitStr = 'millilitre';
  if (unitStr === 'g' || unitStr === 'gr') unitStr = 'gramme';
  if (unitStr === 'kg') unitStr = 'kilogramme';

  return { volume, unitStr };
};

const isCategoryMatch = (productCatId, filterCatId, allCats) => {
  if (filterCatId === 'all') return true;
  if (filterCatId === 'none') return !productCatId;
  if (!productCatId) return false;
  let currentId = typeof productCatId === 'object' ? productCatId._id : productCatId;
  while (currentId) {
    if (currentId === filterCatId) return true;
    let currentCat = allCats.find(cat => cat._id === currentId);
    if (!currentCat || !currentCat.parent) break;
    currentId = typeof currentCat.parent === 'object' ? currentCat.parent._id : currentCat.parent;
  }
  return false;
};

export default function ProductsManagement({
  products = [],
  categories = [],
  marques = [],
  unites = [],
  formats = [],
  lots = [],
  onAdd,
  onEdit,
  onDelete,
  onAddCategorie,
  onAddMarque,
  onAddUnite,
  onAddFormat,
  onAddLot,
  onRefreshCategories,
  onBulkUpdateCategory,
  onBulkUpdateMarketplaceVisibility,
  onBulkDelete,
  onBulkUpdate,
  onBulkAddStock,
  readOnly = false,
  hideHeader = false
}) {

  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const itemsPerPage = 60;
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [showBarcodeScanner, setShowBarcodeScanner] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [selectedProductIds, setSelectedProductIds] = useState([]);
  const [isSelectionMode, setIsSelectionMode] = useState(false);

  // États pour la conversion de poids
  const [selectedWeightUnit, setSelectedWeightUnit] = useState('kg');
  const [displayWeight, setDisplayWeight] = useState('');

  // États pour les opérations en masse
  const [showBulkEditModal, setShowBulkEditModal] = useState(false);
  const [bulkEditData, setBulkEditData] = useState({
    marque: '',
    unite: '',
    format: '',
    lots: [],
    lotsMode: 'add',
    poids_unitaire: '',
    displayWeight: '',
    selectedWeightUnit: 'kg',
    seuil_minimum: '',
    prix_reference: '',
    fieldsToUpdate: {
      marque: false,
      unite: false,
      format: false,
      lots: false,
      poids_unitaire: false,
      seuil_minimum: false,
      prix_reference: false
    }
  });

  // État pour l'ajout de stock en masse
  const [showBulkStockModal, setShowBulkStockModal] = useState(false);
  const [bulkStockData, setBulkStockData] = useState({
    quantite: '',
    lot_selectionne: '',
    prix_unitaire: '',
    commentaire: ''
  });

  // Extraire les lots disponibles pour les produits sélectionnés (Union des lots)
  const availableLotsForSelection = useMemo(() => {
    if (!selectedProductIds.length) return [];
    const selectedProducts = products.filter(p => selectedProductIds.includes(p._id));
    const allLots = [];
    selectedProducts.forEach(p => {
      if (p.lots) {
        p.lots.forEach(l => {
          if (!allLots.find(existing => existing._id === l._id)) {
            allLots.push(l);
          }
        });
      }
    });
    return allLots;
  }, [selectedProductIds, products]);


  // Fonction pour formater le nom du produit (sprite_lemon -> Sprite Lemon)
  const formatProductName = (name) => {
    if (!name) return 'N/A';
    return name
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  };

  // Fonction pour formater le prix (2.5 -> 2,500)
  const formatPrice = (price) => {
    if (!price) return '0,000';
    const numPrice = parseFloat(price);
    return numPrice.toFixed(3).replace('.', ',');
  };

  // États temporaires pour les filtres
  const [tempFilterCategory, setTempFilterCategory] = useState('all');
  const [tempFilterUnite, setTempFilterUnite] = useState('all');
  const [tempFilterMarque, setTempFilterMarque] = useState('all');
  const [tempFilterFormat, setTempFilterFormat] = useState('all');
  const [tempFilterMarketplace, setTempFilterMarketplace] = useState('all');

  // États appliqués
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterUnite, setFilterUnite] = useState('all');
  const [filterMarque, setFilterMarque] = useState('all');
  const [filterFormat, setFilterFormat] = useState('all');
  const [filterMarketplace, setFilterMarketplace] = useState('all');

  const [formData, setFormData] = useState({
    nom: '',
    code_barre: '', // 🆕 Code à barres EAN
    prix_reference: 0,
    seuil_minimum: 0,
    categorie: '',
    marque: '',
    unite: '',
    format: '', // Format d'emballage (ex: 1.5L, 330ml, etc.)
    poids_unitaire: 0, // ⚖️ Poids unitaire en kg
    lots: [], // Changé pour supporter plusieurs lots
    mainCategory: '', // 🆕 Pour le filtrage UI (L1)
    subCategory: '', // 🆕 Pour le filtrage UI (L2)
    visibleMarketplace: true, // 🆕 Visibilité Marketplace
    image: null, // Nouveau champ pour l'image (File object)
    imageUrl: null // 🆕 Champ pour l'image externe (URL string)
  });


  const [imagePreview, setImagePreview] = useState(null);
  const [deleteImage, setDeleteImage] = useState(false); // Flag pour supprimer l'image
  const [showImageModal, setShowImageModal] = useState(false); // Modal pour afficher l'image en grand
  const [selectedImage, setSelectedImage] = useState(null); // Image sélectionnée pour le modal
  const [errorMessage, setErrorMessage] = useState(''); // Error message state


  const [showCategoryManager, setShowCategoryManager] = useState(false); // 🆕 Manager modal
  const [showLotManager, setShowLotManager] = useState(false); // 🆕 Lot Manager modal (unified)
  const [lotManagerMode, setLotManagerMode] = useState('category'); // 'category' | 'format'
  const [showPhotoCapturer, setShowPhotoCapturer] = useState(false); // 🆕 Photo modal


  // Auto-dismiss error after 5 seconds
  React.useEffect(() => {
    if (errorMessage) {
      const timer = setTimeout(() => {
        setErrorMessage('');
      }, 5000);

      return () => clearTimeout(timer);
    }
  }, [errorMessage]);

  // Quick add modals
  const [showCategorieModal, setShowCategorieModal] = useState(false);
  const [showMarqueModal, setShowMarqueModal] = useState(false);
  const [showUniteModal, setShowUniteModal] = useState(false);
  const [showFormatModal, setShowFormatModal] = useState(false);
  const [showLotModal, setShowLotModal] = useState(false);
  const [newCategorie, setNewCategorie] = useState({ nom: '', parent: '' });

  const [newMarque, setNewMarque] = useState('');
  const [newUnite, setNewUnite] = useState({ nom: '', symbole: '' });
  const [newFormat, setNewFormat] = useState({ nom: '', volume: '' });
  const [newLot, setNewLot] = useState({ nom: '', quantite_unitaire: '', description: '' });

  // Synchroniser formData.format quand editingProduct change
  useEffect(() => {
    if (editingProduct && editingProduct.format) {
      setFormData(prev => ({
        ...prev,
        format: editingProduct.format._id || editingProduct.format
      }));
    }
  }, [editingProduct]);

  const hasActiveFilters = filterCategory !== 'all' || filterUnite !== 'all' || filterMarque !== 'all' || filterFormat !== 'all' || filterMarketplace !== 'all';

  const handleOpenFilter = () => {
    setTempFilterCategory(filterCategory);
    setTempFilterUnite(filterUnite);
    setTempFilterMarque(filterMarque);
    setTempFilterFormat(filterFormat);
    setTempFilterMarketplace(filterMarketplace);
    setShowFilterModal(true);
  };

  const handleApplyFilters = () => {
    setFilterCategory(tempFilterCategory);
    setFilterUnite(tempFilterUnite);
    setFilterMarque(tempFilterMarque);
    setFilterFormat(tempFilterFormat);
    setFilterMarketplace(tempFilterMarketplace);
    setPage(1);
    setShowFilterModal(false);
  };

  const handleResetFilters = () => {
    setTempFilterCategory('all');
    setTempFilterUnite('all');
    setTempFilterMarque('all');
    setTempFilterFormat('all');
    setTempFilterMarketplace('all');
  };

  // ⚖️ Auto-calcul du poids quand le format change
  useEffect(() => {
    if (!formData.poids_unitaire || formData.poids_unitaire === 0) {
      const selectedFormat = formats.find(f => f._id === formData.format);
      if (selectedFormat && selectedFormat.nom) {
        // Utiliser la même logique d'extraction que parseQuantityAndUnit
        const parsed = parseQuantityAndUnit(selectedFormat.nom);
        if (parsed) {
          const volumeNum = parseFloat(parsed.volume);
          if (!isNaN(volumeNum)) {
            let weightInKg = volumeNum;
            if (parsed.unitStr === 'gramme' || parsed.unitStr === 'millilitre') weightInKg = volumeNum / 1000;
            else if (parsed.unitStr === 'centilitre') weightInKg = volumeNum / 100;

            setFormData(prev => ({ ...prev, poids_unitaire: weightInKg }));
          }
        }
      }
    }
  }, [formData.format, formats]);

  // ⚖️ Conversion automatique du poids en KG
  useEffect(() => {
    const value = parseFloat(displayWeight);
    if (isNaN(value) || value <= 0) {
      setFormData(prev => ({ ...prev, poids_unitaire: 0 }));
      return;
    }

    let inKg = value;
    if (selectedWeightUnit === 'g') inKg = value / 1000;
    else if (selectedWeightUnit === 'ml') inKg = value / 1000;
    else if (selectedWeightUnit === 'cl') inKg = value / 100;
    else if (selectedWeightUnit === 'l') inKg = value; // 1L ≈ 1kg

    setFormData(prev => ({ ...prev, poids_unitaire: inKg }));
  }, [displayWeight, selectedWeightUnit]);

  // ⚖️ Conversion automatique du poids en KG pour le mode EN MASSE
  useEffect(() => {
    const value = parseFloat(bulkEditData.displayWeight);
    if (isNaN(value) || value <= 0) {
      setBulkEditData(prev => ({ ...prev, poids_unitaire: 0 }));
      return;
    }

    let inKg = value;
    if (bulkEditData.selectedWeightUnit === 'g') inKg = value / 1000;
    else if (bulkEditData.selectedWeightUnit === 'ml') inKg = value / 1000;
    else if (bulkEditData.selectedWeightUnit === 'cl') inKg = value / 100;
    else if (bulkEditData.selectedWeightUnit === 'l') inKg = value;

    setBulkEditData(prev => ({ ...prev, poids_unitaire: inKg }));
  }, [bulkEditData.displayWeight, bulkEditData.selectedWeightUnit]);

  const handleClearAllFilters = () => {
    setSearchTerm('');
    setFilterCategory('all');
    setFilterUnite('all');
    setFilterMarque('all');
    setFilterFormat('all');
    setFilterMarketplace('all');
    setPage(1);
  };

  // 🆕 Récupérer les lots d'une catégorie, de ses parents ET de sa descendance
  const getCategoryHierarchyLots = (id) => {
    if (!id) return [];
    const stack = new Set();
    
    // 1. Remonter vers les parents (Rayon, Division...) pour inclure les lots hérités
    let currentId = id;
    while (currentId) {
      const cat = categories.find(c => String(c._id) === String(currentId));
      if (!cat) break;
      if (cat.lots) {
        cat.lots.forEach(l => stack.add(String(typeof l === 'object' ? l._id : l)));
      }
      currentId = cat.parent && typeof cat.parent === 'object' ? cat.parent._id : cat.parent;
    }
    
    // 2. Descendre vers toute la descendance (Segments...) pour inclure les lots enfants
    const collectDown = (nodeId) => {
      categories
        .filter(c => {
          const pId = c.parent && typeof c.parent === 'object' ? c.parent._id : c.parent;
          return String(pId) === String(nodeId);
        })
        .forEach(child => {
          if (child.lots) {
            child.lots.forEach(l => stack.add(String(typeof l === 'object' ? l._id : l)));
          }
          collectDown(child._id);
        });
    };
    
    collectDown(id);
    return Array.from(stack);
  };

  // 🆕 Vérifier si une catégorie est une feuille (n'a pas d'enfants)
  const isLeafCategory = (catId) => {
    if (!catId) return false;
    return !categories.some(c => {
      const parentId = c.parent && typeof c.parent === 'object' ? c.parent._id : c.parent;
      return String(parentId) === String(catId);
    });
  };

  // 🆕 Helper central pour changer de catégorie tout en synchronisant les lots
  const handleCategoryChangeWithLots = (newMain, newSub, newLeaf) => {
    const leafId = newLeaf || newSub || newMain;
    const oldLeafId = formData.categorie || formData.subCategory || formData.mainCategory;

    // 1. Lots qui "appartenaient" à l'ancienne sélection
    const oldLotsAllowed = getCategoryHierarchyLots(oldLeafId);
    
    // 2. Lots qui "appartiennent" à la nouvelle sélection
    const nextLotsAllowed = getCategoryHierarchyLots(leafId);
    
    const currentSelected = formData.lots || [];
    
    // 3. Identifier les lots "spéciaux" : sélectionnés mais n'appartenant pas à la hiérarchie précédente
    const specialLots = currentSelected.filter(id => !oldLotsAllowed.includes(String(id)));
    
    // 4. Fusionner : Nouveaux lots hiérarchiques + Lots spéciaux conservés
    const finalLots = Array.from(new Set([...nextLotsAllowed, ...specialLots]));
    
    // 🆕 Log détaillé pour debug
    const getLotNames = (ids) => ids.map(id => lots.find(l => String(l._id) === String(id))?.nom || id);
    
    console.log("🔄 Sync Hierarchy Lots:", {
      from: categories.find(c => String(c._id) === String(oldLeafId))?.nom || oldLeafId,
      to: categories.find(c => String(c._id) === String(leafId))?.nom || leafId,
      oldStack: getLotNames(oldLotsAllowed),
      newStack: getLotNames(nextLotsAllowed),
      specialKept: getLotNames(specialLots),
      final: getLotNames(finalLots)
    });

    setFormData({
      ...formData,
      mainCategory: newMain,
      subCategory: newSub,
      categorie: newLeaf,
      lots: finalLots
    });
  };

  // 🆕 Filtrer les lots disponibles selon toute la hiérarchie sélectionnée (L1, L2, L3)
  // 🆕 Désormais, on affiche TOUT par défaut comme demandé par l'utilisateur
  const availableLotsForSelectedCategory = useMemo(() => {
    return lots || [];
  }, [lots]);


  const filteredProducts = useMemo(() => {
    return products.filter(product => {
      const productCode = getProductCode(product);
      const formattedCode = getFormattedProductCode(product);

      const matchesSearch =
        product.nom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.format?.nom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        productCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        formattedCode.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesCategory = isCategoryMatch(product.categorie, filterCategory, categories);
      const matchesUnite = filterUnite === 'all' || product.unite?._id === filterUnite;
      const matchesMarque = filterMarque === 'all' || product.marque?._id === filterMarque;
      const matchesFormat = filterFormat === 'all' || product.format?._id === filterFormat;
      const matchesMarketplace = filterMarketplace === 'all' || 
        (filterMarketplace === 'visible' ? product.visibleMarketplace !== false : product.visibleMarketplace === false);

      return matchesSearch && matchesCategory && matchesUnite && matchesMarque && matchesFormat && matchesMarketplace;
    }).sort((a, b) => {
      const dateA = new Date(a.createdAt || parseInt(a._id.substring(0, 8), 16) * 1000 || 0);
      const dateB = new Date(b.createdAt || parseInt(b._id.substring(0, 8), 16) * 1000 || 0);
      return dateB - dateA;
    });
  }, [products, searchTerm, filterCategory, filterUnite, filterMarque, filterFormat, filterMarketplace, categories]);

  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
  const paginatedProducts = useMemo(() => {
    const start = (page - 1) * itemsPerPage;
    return filteredProducts.slice(start, start + itemsPerPage);
  }, [filteredProducts, page]);

  const handleOpenModal = (product = null) => {
    setErrorMessage(''); // Clear error when opening modal
    if (product) {
      setEditingProduct(product);

      const productCategory = categories.find(c => c._id === (product.categorie?._id || product.categorie));

      // Tracer l'ascendance (L3 -> L2 -> L1)
      let l1Id = '';
      let l2Id = '';
      let l3Id = '';

      if (productCategory) {
        if (productCategory.parent) {
          const parentId = typeof productCategory.parent === 'object' ? productCategory.parent._id : productCategory.parent;
          const parent = categories.find(c => c._id === parentId);

          if (parent && parent.parent) {
            // C'est du L3
            const grandParentId = typeof parent.parent === 'object' ? parent.parent._id : parent.parent;
            l3Id = productCategory._id;
            l2Id = parent._id;
            l1Id = grandParentId;
          } else if (parent) {
            // C'est du L2
            l2Id = productCategory._id;
            l1Id = parent._id;
          }
        } else {
          // C'est du L1
          l1Id = productCategory._id;
        }
      }


      const newFormData = {
        nom: product.nom || '',
        code_barre: product.code_barre || '', // 🆕
        prix_reference: product.prix_reference || 0,
        seuil_minimum: product.seuil_minimum || 0,
        categorie: l3Id || l2Id || l1Id,
        mainCategory: l1Id,
        subCategory: l2Id || '',
        marque: product.marque?._id || '',
        unite: product.unite?._id || '',
        format: product.format?._id || '',
        poids_unitaire: product.poids_unitaire || 0,
        visibleMarketplace: product.visibleMarketplace !== false,
        // Extraire les IDs des lots si ce sont des objets
        lots: product.lots ? product.lots.map(lot => typeof lot === 'object' ? lot._id : lot) : [],
        image: null,
        imageUrl: (product.image && product.image.startsWith('http')) ? product.image : null
      };

      setFormData(newFormData);
      setDisplayWeight(product.poids_unitaire?.toString() || '');
      setSelectedWeightUnit('kg');

      // Afficher l'image existante si elle existe
      if (product.image) {
        setImagePreview(getImageUrl(product.image));
      } else {
        setImagePreview(null);
      }
      setDeleteImage(false);
    } else {
      setEditingProduct(null);
      setFormData({
        nom: '',
        code_barre: '', // 🆕
        prix_reference: 0,
        seuil_minimum: 0,
        categorie: '',
        marque: '',
        unite: '',
        format: '',
        poids_unitaire: 0,
        lots: [],
        mainCategory: '',
        subCategory: '',
        visibleMarketplace: true,
        image: null,
        imageUrl: null
      });

      setDisplayWeight('');
      setSelectedWeightUnit('kg');
      setImagePreview(null);
      setDeleteImage(false);
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingProduct(null);
    setImagePreview(null);
    setDeleteImage(false);
    setDisplayWeight('');
    setSelectedWeightUnit('kg');
    // Ne pas réinitialiser formData ici - cela sera fait dans handleOpenModal
  };

  const toggleProductSelection = (productId) => {
    setSelectedProductIds(prev =>
      prev.includes(productId)
        ? prev.filter(id => id !== productId)
        : [...prev, productId]
    );
  };

  const handleBulkUpdateCategory = async (newCategoryId) => {
    if (selectedProductIds.length === 0) return;
    try {
      if (onBulkUpdateCategory) {
        await onBulkUpdateCategory(selectedProductIds, newCategoryId);
      }
      setSelectedProductIds([]);
      setIsSelectionMode(false);
      if (onRefreshCategories) await onRefreshCategories();
    } catch (err) {
      console.error('Erreur lors du déplacement en vrac:', err);
      alert('Erreur lors du déplacement des produits');
    }
  };

  const handleBulkDelete = async () => {
    if (selectedProductIds.length === 0) return;
    if (window.confirm(`Êtes-vous sûr de vouloir supprimer ${selectedProductIds.length} produits ?`)) {
      try {
        if (onBulkDelete) {
          await onBulkDelete(selectedProductIds);
        }
        setSelectedProductIds([]);
        setIsSelectionMode(false);
      } catch (err) {
        console.error('Erreur lors de la suppression en vrac:', err);
        alert('Erreur lors de la suppression des produits');
      }
    }
  };

  const handleBulkUpdateSubmit = async (e) => {
    e.preventDefault();
    if (selectedProductIds.length === 0) return;

    const updates = {};
    const { fieldsToUpdate } = bulkEditData;

    if (fieldsToUpdate.marque) updates.marque = bulkEditData.marque;
    if (fieldsToUpdate.unite) updates.unite = bulkEditData.unite;
    if (fieldsToUpdate.format) updates.format = bulkEditData.format;
    if (fieldsToUpdate.lots) {
      updates.lots = bulkEditData.lots;
      updates.lotsMode = bulkEditData.lotsMode;
    }
    if (fieldsToUpdate.poids_unitaire) updates.poids_unitaire = bulkEditData.poids_unitaire;
    if (fieldsToUpdate.seuil_minimum) updates.seuil_minimum = bulkEditData.seuil_minimum;
    if (fieldsToUpdate.prix_reference) updates.prix_reference = bulkEditData.prix_reference;

    if (Object.keys(updates).length === 0) {
      alert('Veuillez sélectionner au moins un champ à modifier');
      return;
    }

    try {
      if (onBulkUpdate) {
        await onBulkUpdate(selectedProductIds, updates);
      }
      setShowBulkEditModal(false);
      setSelectedProductIds([]);
      setIsSelectionMode(false);
      // Reset bulk edit data
      setBulkEditData({
        marque: '', unite: '', format: '', lots: [], lotsMode: 'add',
        poids_unitaire: '', displayWeight: '', selectedWeightUnit: 'kg', 
        seuil_minimum: '', prix_reference: '',
        fieldsToUpdate: { 
          marque: false, unite: false, format: false, lots: false, 
          poids_unitaire: false, seuil_minimum: false, prix_reference: false 
        }
      });
    } catch (err) {
      console.error('Erreur lors de la mise à jour en vrac:', err);
      alert('Erreur lors de la mise à jour des produits');
    }
  };

  const handleBulkAddStockSubmit = async (e) => {
    e.preventDefault();
    if (selectedProductIds.length === 0) return;
    if (!bulkStockData.quantite) {
      alert('Veuillez saisir une quantité');
      return;
    }

    try {
      if (onBulkAddStock) {
        await onBulkAddStock(selectedProductIds, bulkStockData);
      }
      setShowBulkStockModal(false);
      setSelectedProductIds([]);
      setIsSelectionMode(false);
      setBulkStockData({
        quantite: '',
        lot_selectionne: '',
        prix_unitaire: '',
        commentaire: ''
      });
    } catch (err) {
      console.error('Erreur lors de l\'ajout de stock en masse:', err);
      alert('Erreur lors de l\'ajout de stock');
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Vérifier le type de fichier
      if (!file.type.startsWith('image/')) {
        setErrorMessage('Veuillez sélectionner une image valide');
        return;
      }
      // Vérifier la taille (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setErrorMessage('L\'image ne doit pas dépasser 5MB');
        return;
      }
      setErrorMessage(''); // Clear error
      setFormData({ ...formData, image: file, imageUrl: null }); // Un fichier local retire l'image externe
      // Créer un aperçu
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePhotoCapture = (file) => {
    if (file) {
      setErrorMessage('');
      setFormData({ ...formData, image: file, imageUrl: null });
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };


  /**
   * 🆕 Sélectionne l'image de meilleure qualité disponible
   */
  const findBestImageFromOFF = (product) => {
    if (!product) return null;

    // 1. Toujours tenter de récupérer la version "Full" (HD) de l'image de face
    const selectedFront = product.selected_images?.front?.display;
    if (selectedFront) {
      const bestLangUrl = selectedFront.fr || selectedFront.en || Object.values(selectedFront)[0];
      if (bestLangUrl) {
        // On remplace le format compressé (400) par le format original (full)
        return bestLangUrl.replace(/\.400\.jpg$/, '.full.jpg');
      }
    }

    // 2. Si pas de sélection "front", on cherche l'image brute la plus grande
    if (product.images) {
      let largestImgUrl = null;
      let maxArea = 0;

      Object.entries(product.images).forEach(([key, data]) => {
        if (!isNaN(key) && data.sizes?.full) {
          const area = (data.sizes.full.h || 0) * (data.sizes.full.w || 0);
          if (area > maxArea) {
            maxArea = area;
            // On reconstruit l'URL à partir de l'image de base si possible
            if (product.image_url) {
              const baseUrl = product.image_url.substring(0, product.image_url.lastIndexOf('/') + 1);
              largestImgUrl = `${baseUrl}${key}.full.jpg`;
            }
          }
        }
      });
      if (largestImgUrl) return largestImgUrl;
    }

    return product.image_front_url || product.image_url;
  };

  /**
   * 🆕 Recherche les informations du produit sur Open Food Facts ou via QR intelligent
   */
  const handleBarcodeLookup = async (rawBarcode) => {
    const barcode = rawBarcode?.toString().trim();
    if (!barcode || barcode.length < 8) return;

    try {
      // 1. Tenter d'interpréter comme du JSON (QR Code intelligent)
      try {
        if (barcode.startsWith('{') && barcode.endsWith('}')) {
          const qrData = JSON.parse(barcode);
          const newFormData = { ...formData };

          if (qrData.nom) newFormData.nom = qrData.nom;
          if (qrData.prix || qrData.prix_reference) newFormData.prix_reference = qrData.prix || qrData.prix_reference;
          if (qrData.seuil) newFormData.seuil_minimum = qrData.seuil;

          if (qrData.marque) {
            let match = findMatchingItem(qrData.marque, marques);
            if (!match && onAddMarque) match = await onAddMarque({ nom: qrData.marque });
            if (match) newFormData.marque = match._id;
          }
          if (qrData.categorie) {
            let match = findMatchingItem(qrData.categorie, categories);
            // 🆕 Désactivation de la création automatique pour les catégories
            if (match) newFormData.categorie = match._id;
          }
          if (qrData.unite) {
            let match = findMatchingItem(qrData.unite, unites);
            if (!match && onAddUnite) match = await onAddUnite({ nom: qrData.unite });
            if (match) newFormData.unite = match._id;
          }
          if (qrData.format) {
            let match = findMatchingItem(qrData.format, formats);
            if (!match && onAddFormat) match = await onAddFormat({ nom: qrData.format });
            if (match) newFormData.format = match._id;
          }
          if (qrData.lot) {
            let match = findMatchingItem(qrData.lot, lots);
            if (!match && onAddLot) {
              const qtyMatch = qrData.lot.match(/(\d+)/);
              const qty = qtyMatch ? parseInt(qtyMatch[0]) : 1;
              match = await onAddLot({ nom: qrData.lot, quantite_unitaire: qty });
            }
            if (match) newFormData.lots = [...(newFormData.lots || []), match._id];
          }

          setFormData(newFormData);
          return;
        }
      } catch (e) {
        console.warn('Échec du parsing JSON QR, tentative serveur interne...');
      }

      // 2. API Open Food Facts (v2)
      const response = await fetch(`https://world.openfoodfacts.org/api/v2/product/${barcode}.json`);
      const data = await response.json();

      if (data.status === 1 && data.product) {
        const product = data.product;
        let brandId = '', categoryId = '', unitId = '', formatId = '', extractedWeightVal = null;

        if (product.brands) {
          const firstBrand = product.brands.split(',')[0].trim();
          let brandMatch = findMatchingItem(firstBrand, marques);
          if (!brandMatch && onAddMarque) brandMatch = await onAddMarque({ nom: firstBrand });
          if (brandMatch) brandId = brandMatch._id;
        }

        const categoriesRaw = product.categories_fr || product.categories;
        if (categoriesRaw) {
          for (const catName of categoriesRaw.split(',')) {
            const trimmedCat = catName.trim();
            if (!trimmedCat) continue;
            let catMatch = findMatchingItem(trimmedCat, categories);
            // 🆕 Désactivation de la création automatique pour les catégories
            if (catMatch) { categoryId = catMatch._id; break; }
          }
        }

        if (product.quantity) {
          const parsed = parseQuantityAndUnit(product.quantity);
          if (parsed) {
            let unitMatch = findMatchingItem(parsed.unitStr, unites);
            if (!unitMatch && onAddUnite) unitMatch = await onAddUnite({ nom: parsed.unitStr });
            if (unitMatch) unitId = unitMatch._id;

            const volStr = parsed.volume.toString();
            let formatMatch = formats.find(f => f.nom?.toLowerCase().includes(volStr) || f.volume?.toString() === volStr);
            if (!formatMatch && onAddFormat) formatMatch = await onAddFormat({ nom: product.quantity, volume: parsed.volume });
            if (formatMatch) formatId = formatMatch._id;

            const volumeNum = parseFloat(parsed.volume);
            if (!isNaN(volumeNum)) {
              let weightInKg = volumeNum;
              if (parsed.unitStr === 'gramme' || parsed.unitStr === 'millilitre') weightInKg = volumeNum / 1000;
              else if (parsed.unitStr === 'centilitre') weightInKg = volumeNum / 100;
              extractedWeightVal = weightInKg;
            }
          }
        }

        setFormData(prev => {
          const newFormData = {
            ...prev,
            nom: product.product_name_fr || product.product_name || prev.nom || '',
            marque: brandId || prev.marque,
            categorie: categoryId || prev.categorie,
            unite: unitId || prev.unite,
            format: formatId || prev.format,
            code_barre: barcode,
            poids_unitaire: extractedWeightVal || prev.poids_unitaire
          };

          if (extractedWeightVal) {
            setDisplayWeight(extractedWeightVal.toString());
            setSelectedWeightUnit('kg');
          }
          return newFormData;
        });

        const bestImg = findBestImageFromOFF(product);
        if (bestImg) {
          setImagePreview(bestImg);
          setFormData(prev => ({ ...prev, imageUrl: bestImg }));
        }
      } else {
        // 3. Fallback UPCitemdb
        try {
          const upcResponse = await fetch(`https://api.upcitemdb.com/prod/trial/lookup?upc=${barcode}`);
          const upcData = await upcResponse.json();

          if (upcData.total > 0 && upcData.items?.length > 0) {
            const item = upcData.items[0];
            let brandId = '', categoryId = '';

            if (item.brand) {
              let brandMatch = findMatchingItem(item.brand, marques);
              if (!brandMatch && onAddMarque) brandMatch = await onAddMarque({ nom: item.brand });
              if (brandMatch) brandId = brandMatch._id;
            }
            if (item.category) {
              const catParts = item.category.split('>');
              const catName = catParts[catParts.length - 1].trim();
              let catMatch = findMatchingItem(catName, categories);
              if (!catMatch && onAddCategorie) catMatch = await onAddCategorie({ nom: catName });
              if (catMatch) categoryId = catMatch._id;
            }

            setFormData(prev => ({
              ...prev,
              nom: prev.nom || item.title || '',
              marque: brandId || prev.marque,
              categorie: categoryId || prev.categorie
            }));

            const upcImg = item.images?.length > 0 ? item.images[0] : null;
            if (upcImg) {
              setImagePreview(upcImg);
              setFormData(prev => ({ ...prev, imageUrl: upcImg }));
            }
          } else {
            setErrorMessage('Scanné avec succès, mais aucune donnée trouvée. Saisir le nom manuellement.');
          }
        } catch (upcErr) {
          console.error('Erreur fallback UPCitemdb:', upcErr);
          setErrorMessage('Scanné avec succès, mais aucune donnée trouvée. Saisir le nom manuellement.');
        }
      }
    } catch (err) {
      console.error('Erreur lors de la recherche internet:', err);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    // 🆕 Validation du prix : strictement supérieur à 0
    const prix = parseFloat(formData.prix_reference);
    if (isNaN(prix) || prix <= 0) {
      setErrorMessage("Le prix de référence doit être strictement supérieur à 0.");
      // Scroll vers le haut pour voir l'erreur si nécessaire
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    // 🆕 Règle "Feuille Uniquement" : le produit doit être dans une catégorie terminale
    const finalCatId = formData.categorie;
    if (finalCatId && !isLeafCategory(finalCatId)) {
      setErrorMessage("Veuillez sélectionner la catégorie la plus précise (dernier niveau).");
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    // Créer un FormData pour envoyer le fichier
    const submitData = new FormData();
    submitData.append('nom', formData.nom);
    submitData.append('prix_reference', formData.prix_reference);
    submitData.append('seuil_minimum', formData.seuil_minimum);
    // 🆕 Code à barres EAN (toujours envoyer, même vide pour permettre la suppression)
    submitData.append('code_barre', formData.code_barre || '');

    // Toujours envoyer ces champs, même s'ils sont vides (pour permettre la suppression)
    submitData.append('categorie', formData.categorie || '');
    submitData.append('marque', formData.marque || '');
    submitData.append('unite', formData.unite || '');
    submitData.append('format', formData.format || '');
    submitData.append('poids_unitaire', formData.poids_unitaire || 0);
    submitData.append('visibleMarketplace', formData.visibleMarketplace);

    if (formData.lots && formData.lots.length > 0) {
      formData.lots.forEach(lot => submitData.append('lots[]', lot));
    } else {
      // Envoyer un tableau vide pour supprimer les lots
      submitData.append('lots[]', '');
    }

    if (formData.image) {
      submitData.append('image', formData.image);
    } else if (formData.imageUrl) {
      // Si on n'a pas de fichier mais qu'on a un lien externe
      submitData.append('imageUrl', formData.imageUrl);
    }
    // Indiquer si on veut supprimer l'image existante
    if (deleteImage) {
      submitData.append('deleteImage', 'true');
    }

    if (editingProduct) {
      onEdit(editingProduct._id, submitData);
    } else {
      onAdd(submitData);
    }
    handleCloseModal();
  };

  const handleDelete = (id) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer ce produit ?')) {
      onDelete(id);
    }
  };

  // Quick add handlers
  const handleAddCategorie = async (e) => {
    e.preventDefault();
    if (newCategorie.nom.trim()) {
      const added = await onAddCategorie({
        nom: newCategorie.nom.trim(),
        parent: newCategorie.parent || null
      });
      if (added && added._id) {
        setFormData(prev => ({ ...prev, categorie: added._id }));
      }
      setNewCategorie({ nom: '', parent: '' });
      setShowCategorieModal(false);
    }
  };


  const handleAddMarque = async (e) => {
    e.preventDefault();
    if (newMarque.trim()) {
      const added = await onAddMarque({ nom: newMarque.trim() });
      if (added && added._id) {
        setFormData(prev => ({ ...prev, marque: added._id }));
      }
      setNewMarque('');
      setShowMarqueModal(false);
    }
  };

  const handleAddUnite = async (e) => {
    e.preventDefault();
    if (newUnite.nom.trim()) {
      const added = await onAddUnite(newUnite);
      if (added && added._id) {
        setFormData(prev => ({ ...prev, unite: added._id }));
      }
      setNewUnite({ nom: '', symbole: '' });
      setShowUniteModal(false);
    }
  };

  const handleAddFormat = async (e) => {
    e.preventDefault();
    if (newFormat.nom.trim()) {
      const added = await onAddFormat(newFormat);
      if (added && added._id) {
        setFormData(prev => ({ ...prev, format: added._id }));
      }
      setNewFormat({ nom: '', volume: '' });
      setShowFormatModal(false);
    }
  };

  const handleAddLot = async (e) => {
    e.preventDefault();
    if (newLot.nom.trim() && newLot.quantite_unitaire > 0) {
      const added = await onAddLot(newLot);
      if (added && added._id) {
        setFormData(prev => ({ ...prev, lots: [...(prev.lots || []), added._id] }));
      }
      setNewLot({ nom: '', quantite_unitaire: 1, description: '' });
      setShowLotModal(false);
    }
  };

  const handleViewImage = (product) => {
    setSelectedImage({
      url: getImageUrl(product.image),
      nom: product.nom
    });
    setShowImageModal(true);
  };


  return (
    <div className="space-y-6">
      {/* Header Section - Premium Design */}
      {!hideHeader && (
        <div className="relative mb-4 sm:mb-6 p-4 sm:p-6 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/50 shadow-soft overflow-hidden transition-all">
          {/* Decorative subtle background accents */}
          <div className="absolute top-0 right-0 -mt-6 -mr-6 h-32 w-32 bg-indigo-500/5 dark:bg-indigo-400/10 rounded-full blur-3xl"></div>
          <div className="absolute bottom-0 left-0 -mb-6 -ml-6 h-24 w-24 bg-emerald-500/5 dark:bg-emerald-400/10 rounded-full blur-2xl"></div>
          
          <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex-1">
              <h2 className="text-xl sm:text-2xl md:text-3xl font-display font-bold text-slate-900 dark:text-white tracking-tight mb-1 transition-colors leading-tight">
                Gestion des Produits
              </h2>
              <p className="text-[10px] sm:text-sm text-slate-500 dark:text-slate-400 font-medium transition-colors max-w-2xl leading-relaxed">
                Gérez le catalogue et l'arborescence des rayons en temps réel.
              </p>
            </div>
            {!readOnly && (
              <button
                onClick={() => handleOpenModal()}
                className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-xl shadow-lg shadow-emerald-600/20 hover:shadow-xl transition-all duration-200 font-bold group"
              >
                <span className="text-xl group-hover:rotate-90 transition-transform duration-300">+</span>
                Ajouter Produit
              </button>
            )}
          </div>
        </div>
      )}

      {/* Action Buttons Section */}
      {!readOnly && (
        <div className="flex flex-col sm:flex-row justify-end items-center gap-3 mb-6">
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 sm:gap-3 w-full sm:w-auto">
            <button
              onClick={() => setShowCategoryManager(true)}
              className={`flex items-center justify-center gap-1.5 sm:gap-2 px-3 py-2 sm:px-5 sm:py-2.5 rounded-lg transition-all border font-medium shadow-sm text-xs sm:text-sm ${isSelectionMode && selectedProductIds.length > 0 ? 'bg-indigo-600 text-white border-indigo-600 shadow-indigo-200' : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-700'}`}
            >
              <SquaresPlusIcon className={`w-4 h-4 sm:w-5 sm:h-5 shrink-0 ${isSelectionMode && selectedProductIds.length > 0 ? 'text-white' : 'text-indigo-500'}`} />
              <span className="hidden sm:inline">{isSelectionMode && selectedProductIds.length > 0 ? 'Déplacer les produits' : 'Gérer les catégories'}</span>
              <span className="sm:hidden">{isSelectionMode && selectedProductIds.length > 0 ? 'Déplacer' : 'Catégories'}</span>
            </button>

            {isSelectionMode && selectedProductIds.length > 0 && !readOnly && (
              <>
                <button
                  onClick={() => setShowBulkEditModal(true)}
                  className="flex items-center justify-center gap-1.5 sm:gap-2 px-3 py-2 sm:px-5 sm:py-2.5 bg-amber-500 text-white rounded-lg hover:bg-amber-600 transition-all font-medium shadow-sm text-xs sm:text-sm animate-in zoom-in duration-200"
                >
                  <PencilSquareIcon className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                  <span className="hidden sm:inline">Modifier ({selectedProductIds.length})</span>
                  <span className="sm:hidden">Modif.</span>
                </button>
                <button
                  onClick={handleBulkDelete}
                  className="flex items-center justify-center gap-1.5 sm:gap-2 px-3 py-2 sm:px-5 sm:py-2.5 bg-rose-500 text-white rounded-lg hover:bg-rose-600 transition-all font-medium shadow-sm text-xs sm:text-sm animate-in zoom-in duration-200"
                >
                  <TrashIcon className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                  <span className="hidden sm:inline">Supprimer ({selectedProductIds.length})</span>
                  <span className="sm:hidden">Suppr.</span>
                </button>
                <button
                  onClick={() => setShowBulkStockModal(true)}
                  className="flex items-center justify-center gap-1.5 sm:gap-2 px-3 py-2 sm:px-5 sm:py-2.5 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition-all font-medium shadow-sm text-xs sm:text-sm animate-in zoom-in duration-200"
                >
                  <ArchiveBoxArrowDownIcon className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                  <span className="hidden sm:inline">Ajouter Stock ({selectedProductIds.length})</span>
                  <span className="sm:hidden">Stock</span>
                </button>
              </>
            )}

            <button
              onClick={() => setShowLotManager(true)}
              className="flex items-center justify-center gap-1.5 sm:gap-2 px-3 py-2 sm:px-5 sm:py-2.5 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-700 transition-all border border-slate-200 dark:border-slate-700 font-medium shadow-sm text-xs sm:text-sm"
            >
              <ListBulletIcon className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-500 shrink-0" />
              <span className="hidden sm:inline">Gérer les lots</span>
              <span className="sm:hidden">Lots</span>
            </button>
            <button
              onClick={() => {
                setIsSelectionMode(!isSelectionMode);
                if (isSelectionMode) setSelectedProductIds([]);
              }}
              className={`flex items-center justify-center gap-1.5 sm:gap-2 px-3 py-2 sm:px-5 sm:py-2.5 rounded-lg transition-all border font-medium shadow-sm text-xs sm:text-sm ${isSelectionMode ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-700'}`}
            >
              <FolderIcon className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
              <span className="hidden sm:inline">{isSelectionMode ? 'Quitter Sélection' : 'Sélectionner'}</span>
              <span className="sm:hidden">{isSelectionMode ? 'Quitter' : 'Sélect.'}</span>
            </button>

          </div>
        </div>
      )}


      {/* Filters */}
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 p-3 sm:p-6 transition-colors font-sans">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <SearchBar
              value={searchTerm}
              onChange={(val) => { setSearchTerm(val); setPage(1); }}
              placeholder="Rechercher par nom, code produit ou format..."
            />
          </div>
          <CategoryFilterMenu
            categories={categories}
            selectedCategory={filterCategory}
            onSelectCategory={(catId) => { setFilterCategory(catId); setPage(1); }}
          />
          <button
            onClick={handleOpenFilter}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${hasActiveFilters
              ? 'bg-green-600 text-white hover:bg-green-700'
              : 'bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-600 border border-transparent dark:border-slate-600'
              }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
            </svg>
            Filtres
            {hasActiveFilters && (
              <span className="ml-1 px-2 py-0.5 text-xs bg-white text-green-600 rounded-full font-semibold">
                {[filterCategory !== 'all', filterUnite !== 'all', filterMarque !== 'all', filterFormat !== 'all'].filter(Boolean).length}
              </span>
            )}
          </button>
          {(hasActiveFilters || searchTerm) && (
            <button
              onClick={handleClearAllFilters}
              className="px-4 py-2 text-sm font-medium text-gray-600 dark:text-slate-400 bg-gray-100 dark:bg-slate-700 hover:bg-gray-200 dark:hover:bg-slate-600 rounded-lg transition-colors border border-transparent dark:border-slate-600"
            >
              Réinitialiser
            </button>
          )}

          {/* Sélection en vrac */}
          {isSelectionMode && (
            <div className="flex items-center gap-2 ml-auto border-l border-gray-200 dark:border-slate-700 pl-4 animate-in slide-in-from-right-4 duration-300">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">
                {selectedProductIds.length} sélectionnés
              </span>
              <div className="flex gap-1">
                <button
                  onClick={() => setSelectedProductIds(paginatedProducts.map(p => p._id))}
                  className="px-3 py-1.5 text-xs font-bold bg-indigo-50 text-indigo-600 rounded-lg hover:bg-indigo-100 transition-colors border border-indigo-100"
                >
                  Page
                </button>
                <button
                  onClick={() => setSelectedProductIds([])}
                  className="px-3 py-1.5 text-xs font-bold bg-rose-50 text-rose-600 rounded-lg hover:bg-rose-100 transition-colors border border-rose-100"
                  disabled={selectedProductIds.length === 0}
                >
                  Vider
                </button>
                <div className="w-px h-6 bg-gray-200 dark:bg-slate-700 mx-1"></div>
                <button
                  onClick={() => onBulkUpdateMarketplaceVisibility(selectedProductIds, true)}
                  className="px-3 py-1.5 text-xs font-bold bg-emerald-50 text-emerald-600 rounded-lg hover:bg-emerald-100 transition-colors border border-emerald-100 flex items-center gap-1"
                  disabled={selectedProductIds.length === 0}
                >
                  <EyeIcon className="w-3.5 h-3.5" />
                  Visible
                </button>
                <button
                  onClick={() => onBulkUpdateMarketplaceVisibility(selectedProductIds, false)}
                  className="px-3 py-1.5 text-xs font-bold bg-slate-50 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-600 transition-colors border border-slate-100 dark:border-slate-600 flex items-center gap-1"
                  disabled={selectedProductIds.length === 0}
                >
                  <EyeSlashIcon className="w-3.5 h-3.5" />
                  Masquer
                </button>
              </div>
            </div>
          )}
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
            <SmartSearch
              label="Unité"
              value={tempFilterUnite === 'all' ? '' : tempFilterUnite}
              onChange={(value) => setTempFilterUnite(value || 'all')}
              options={unites}
              placeholder="Rechercher une unité..."
              allowCreate={false}
            />
          </div>

          <div>
            <SmartSearch
              label="Marque"
              value={tempFilterMarque === 'all' ? '' : tempFilterMarque}
              onChange={(value) => setTempFilterMarque(value || 'all')}
              options={marques}
              placeholder="Rechercher une marque..."
              allowCreate={false}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">
              Visibilité Marketplace
            </label>
            <select
              value={tempFilterMarketplace}
              onChange={(e) => setTempFilterMarketplace(e.target.value)}
              className="w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-gray-900 dark:text-slate-200 p-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
            >
              <option value="all">Tous les produits</option>
              <option value="visible">Visible sur Marketplace</option>
              <option value="hidden">Masqué du Marketplace</option>
            </select>
          </div>

          <div>
            <SmartSearch
              label="Format"
              value={tempFilterFormat === 'all' ? '' : tempFilterFormat}
              onChange={(value) => setTempFilterFormat(value || 'all')}
              options={formats || []}
              placeholder="Rechercher un format..."
              allowCreate={false}
            />
          </div>
        </div>
      </FilterModal>

      {/* Products Grid View */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
        {paginatedProducts.length > 0 ? paginatedProducts.map((product) => (
          <div key={product._id} className="bg-white dark:bg-slate-800 rounded-xl shadow-sm dark:shadow-soft-dark border border-gray-200 dark:border-slate-700 hover:shadow-md dark:hover:border-slate-600 transition-all duration-300 overflow-hidden flex flex-col group">
            {/* Image en haut de la carte */}
            <div className="relative h-28 flex items-center justify-center overflow-hidden bg-white dark:bg-slate-900 w-full p-2 transition-colors">
              {product.image ? (
                <img
                  src={getImageUrl(product.image)}
                  alt={product.nom}
                  className={`w-full h-full object-contain transition-transform duration-500 product-image-blending ${isSelectionMode ? 'group-hover:scale-105 cursor-pointer' : 'group-hover:scale-110 cursor-zoom-in'}`}
                  onClick={() => isSelectionMode ? toggleProductSelection(product._id) : handleViewImage(product)}
                />
              ) : (
                <div
                  className={`flex items-center justify-center h-full w-full bg-slate-50 dark:bg-slate-800/50 rounded-lg transition-colors ${isSelectionMode ? 'cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700' : ''}`}
                  onClick={() => isSelectionMode && toggleProductSelection(product._id)}
                >
                  <CubeIcon className="w-12 h-12 text-slate-300 dark:text-slate-600" />
                </div>
              )}

              {/* Checkbox de sélection - uniquement en mode sélection */}
              {isSelectionMode && (
                <div className="absolute top-2 right-2 z-20 animate-in zoom-in duration-200">
                  <input
                    type="checkbox"
                    checked={selectedProductIds.includes(product._id)}
                    onChange={() => toggleProductSelection(product._id)}
                    className="w-6 h-6 rounded border-2 border-slate-300 text-blue-600 focus:ring-blue-500 transition-all cursor-pointer shadow-sm bg-white/80 backdrop-blur-sm"
                    onClick={(e) => e.stopPropagation()}
                  />
                </div>
              )}

              {/* Toggle Visibilité Marketplace */}
              {!isSelectionMode && !readOnly && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    const updatedVisible = product.visibleMarketplace === false ? true : false;
                    onEdit(product._id, { visibleMarketplace: updatedVisible });
                  }}
                  className={`absolute top-2 right-2 z-20 p-1.5 rounded-lg backdrop-blur-md transition-all shadow-sm border ${
                    product.visibleMarketplace !== false
                      ? 'bg-emerald-50/80 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-800/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/60'
                      : 'bg-slate-50/80 dark:bg-slate-900/40 text-slate-400 dark:text-slate-500 border-slate-100 dark:border-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-900/60'
                  }`}
                  title={product.visibleMarketplace !== false ? "Visible sur le Marketplace" : "Masqué du Marketplace"}
                >
                  {product.visibleMarketplace !== false ? (
                    <EyeIcon className="w-4 h-4" />
                  ) : (
                    <EyeSlashIcon className="w-4 h-4" />
                  )}
                </button>
              )}

              {/* Badge code produit - petit en haut à gauche à l'extrémité */}
              <div className="absolute top-0 left-0 z-10 scale-[0.85] origin-top-left">
                <div className="bg-white/95 dark:bg-slate-800/95 backdrop-blur-sm rounded-br-lg shadow-sm border-r border-b border-gray-100 dark:border-slate-700 flex items-center justify-center p-0.5 transition-colors">
                  <ProductCodeBadge produit={product} size="xs" />
                </div>
              </div>
            </div>

            <div className="p-2.5 flex flex-col flex-1 bg-white dark:bg-slate-800 transition-colors">
              {/* Product Header */}
              <div className="mb-2.5">
                <h3 className="font-semibold text-xs text-gray-800 dark:text-slate-200 mb-1 leading-tight line-clamp-2 min-h-[2rem] transition-colors" title={product.nom}>
                  {formatProductName(product.nom)}
                </h3>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="text-lg font-bold text-gray-900 dark:text-slate-100 leading-none transition-colors">{formatPrice(product.prix || product.prix_reference)}</span>
                  <span className="text-xs font-semibold text-gray-400 uppercase">DT</span>
                </div>
              </div>

              {/* Product Details */}
              <div className="space-y-1 mb-2.5 text-[10px] flex-1">
                <div className="flex items-center justify-between text-gray-500 dark:text-slate-400 bg-gray-50 dark:bg-slate-900/50 px-2 py-0.5 rounded transition-colors">
                  <span className="flex items-center gap-1.5">
                    <FolderIcon className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                    Catégorie
                  </span>
                  <span className="font-medium text-gray-700 dark:text-slate-300 text-right transition-colors truncate max-w-[100px]" title={product.categorie?.nom}>{product.categorie?.nom || 'N/A'}</span>
                </div>
                <div className="flex items-center justify-between text-gray-500 dark:text-slate-400 bg-gray-50 dark:bg-slate-900/50 px-2 py-0.5 rounded transition-colors">
                  <span className="flex items-center gap-1.5">
                    <TagIcon className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    Marque
                  </span>
                  <span className="font-medium text-gray-700 dark:text-slate-300 text-right transition-colors truncate max-w-[100px]" title={product.marque?.nom}>{product.marque?.nom || 'N/A'}</span>
                </div>
                {product.format && (
                  <div className="flex items-center justify-between text-gray-500 dark:text-slate-400 bg-gray-50 dark:bg-slate-900/50 px-2 py-0.5 rounded transition-colors">
                    <span className="flex items-center gap-1.5">
                      <CubeIcon className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      Format
                    </span>
                    <span className="font-medium text-gray-700 dark:text-slate-300 text-right whitespace-normal transition-colors">
                      {product.format.nom}{product.format.volume ? ` (${product.format.volume})` : ''}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between text-gray-500 dark:text-slate-400 bg-blue-50/50 dark:bg-blue-900/20 px-2 py-0.5 rounded transition-colors border border-blue-100/50 dark:border-blue-800/30">
                  <span className="flex items-center gap-1.5">
                    <svg className="w-3.5 h-3.5 text-blue-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
                    </svg>
                    Poids
                  </span>
                  <span className="font-bold text-blue-700 dark:text-blue-400 text-right whitespace-normal transition-colors">
                    {product.poids_unitaire ? `${product.poids_unitaire.toFixed(2)} kg` : 'Calcul auto'}
                  </span>
                </div>
              </div>

              {/* Actions */}
              {!readOnly && (
                <div className="mt-auto pt-2.5 border-t border-gray-100 flex gap-2">
                  <button
                    onClick={() => handleOpenModal(product)}
                    className="flex-1 inline-flex items-center justify-center px-1 py-1.5 rounded-md text-xs font-medium text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30 border border-indigo-100 dark:border-indigo-800/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 hover:border-indigo-200 dark:hover:border-indigo-700 transition-all duration-200"
                    title="Modifier le produit"
                  >
                    <svg className="w-3.5 h-3.5 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                    </svg>
                    Modifier
                  </button>
                  <button
                    onClick={() => handleDelete(product._id)}
                    className="flex p-1.5 rounded-md text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-900/30 border border-rose-100 dark:border-rose-800/50 hover:bg-rose-100 dark:hover:bg-rose-900/50 hover:border-rose-200 dark:hover:border-rose-700 hover:text-rose-700 dark:hover:text-rose-300 transition-all duration-200"
                    title="Supprimer le produit"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              )}
            </div>
          </div>
        )) : (
          <div className="col-span-full bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 p-12 text-center transition-colors">
            <div className="flex justify-center mb-4">
              <CubeIcon className="w-16 h-16 text-gray-300 dark:text-slate-600" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-slate-100 mb-2 transition-colors">Aucun produit</h3>
            <p className="text-gray-600 dark:text-slate-400 mb-6 transition-colors">Commencez par ajouter votre premier produit</p>
            {!readOnly && (
              <button
                onClick={() => handleOpenModal()}
                className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
              >
                + Ajouter un produit
              </button>
            )}
          </div>
        )}
      </div>

      {/* Stats and Pagination */}
      {filteredProducts.length > 0 && (
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 p-6 flex flex-col md:flex-row items-center justify-between gap-4 transition-colors">
          <p className="text-sm text-gray-600 dark:text-slate-400 order-2 md:order-1 transition-colors">
            Affichage de {paginatedProducts.length} produit{paginatedProducts.length > 1 ? 's' : ''} sur {filteredProducts.length}
          </p>

          {totalPages > 1 && (
            <div className="flex items-center gap-2 order-1 md:order-2">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1.5 text-sm bg-gray-50 dark:bg-slate-700 border border-gray-200 dark:border-slate-600 rounded-lg disabled:opacity-40 text-gray-700 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-600 transition-colors shadow-sm font-medium"
              >
                ← Préc.
              </button>
              <div className="flex items-center gap-1">
                <span className="text-sm font-bold text-gray-700 dark:text-slate-300 px-2 min-w-[3rem] text-center transition-colors">
                  Page {page} / {totalPages}
                </span>
              </div>
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-3 py-1.5 text-sm bg-gray-50 dark:bg-slate-700 border border-gray-200 dark:border-slate-600 rounded-lg disabled:opacity-40 text-gray-700 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-600 transition-colors shadow-sm font-medium"
              >
                Suiv. →
              </button>
            </div>
          )}
        </div>
      )}

      {/* Modal */}
      {showModal && createPortal(
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[9999] p-4 transition-all animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-xl dark:shadow-soft-dark max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-white/20 dark:border-slate-700 transition-colors">
            {/* Error Message Banner - Fixed at top */}
            {errorMessage && (
              <div className="sticky top-0 z-10 bg-red-50 border-b-2 border-red-200 p-4 flex items-start gap-3 animate-slideDown">
                <svg className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div className="flex-1">
                  <p className="text-sm font-medium text-red-800">{errorMessage}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setErrorMessage('')}
                  className="text-red-400 hover:text-red-600 transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            )}

            <div className="p-6 border-b border-gray-200 dark:border-slate-700 flex justify-between items-center transition-colors">
              <h3 className="text-xl font-bold text-gray-900 dark:text-slate-100 transition-colors">
                {editingProduct ? 'Modifier le Produit' : 'Ajouter un Produit'}
              </h3>
              <button
                onClick={handleCloseModal}
                className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg transition-all"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2 transition-colors">
                  Nom <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.nom}
                  onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
                  className="w-full border border-gray-300 dark:border-slate-600 rounded-lg p-3 focus:ring-2 focus:ring-green-500 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 transition-colors shadow-sm"
                  required
                />
              </div>

              {/* 🆕 Champ Code à Barres EAN */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2 transition-colors">
                  Code à Barres EAN
                  <span className="ml-2 text-xs font-normal text-gray-400 dark:text-slate-500">(optionnel — saisir le code)</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={formData.code_barre}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFormData({ ...formData, code_barre: val });
                      // Lancer la recherche auto si c'est un EAN-13 complet saisi manuellement
                      if (val.length === 13) handleBarcodeLookup(val);
                    }}
                    onBlur={() => {
                      if (formData.code_barre && formData.code_barre.length >= 8) {
                        handleBarcodeLookup(formData.code_barre);
                      }
                    }}
                    placeholder="Ex: 3017620422003"
                    className="flex-1 border border-gray-300 dark:border-slate-600 rounded-lg p-3 focus:ring-2 focus:ring-indigo-500 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 transition-colors shadow-sm font-mono text-sm tracking-widest uppercase"
                  />

                  {/* 🆕 Bouton Scanner via Caméra */}
                  <button
                    type="button"
                    onClick={() => setShowBarcodeScanner(true)}
                    className="flex-shrink-0 p-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-all shadow-sm flex items-center justify-center group"
                    title="Scanner avec la caméra"
                  >
                    <svg className="w-5 h-5 group-active:scale-90 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  </button>

                  {formData.code_barre && (
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, code_barre: '' })}
                      className="flex-shrink-0 p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-all"
                      title="Effacer le code"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  )}
                </div>
                {formData.code_barre && (
                  <div className="mt-1.5 flex items-center gap-1.5">
                    <svg className="w-3.5 h-3.5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                    </svg>
                    <p className="text-xs text-green-600 dark:text-green-400 font-medium">
                      Code enregistré : <span className="font-mono">{formData.code_barre}</span>
                    </p>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2 transition-colors">
                    Prix Référence (DT) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.001"
                    value={formData.prix_reference || ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      // On autorise la saisie telle quelle pour permettre le point décimal (ex: 0.2)
                      if (val === "" || /^[0-9]*\.?[0-9]*$/.test(val)) {
                        setFormData({ ...formData, prix_reference: val });
                      }
                    }}
                    className="w-full border border-gray-300 dark:border-slate-600 rounded-lg p-3 focus:ring-2 focus:ring-green-500 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 transition-colors shadow-sm"
                    required
                    min="0.001"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2 transition-colors">
                    Seuil Minimum
                  </label>
                  <input
                    type="number"
                    value={formData.seuil_minimum || ""}
                    onChange={(e) => {
                      const val = parseInt(e.target.value);
                      if (val >= 0 || e.target.value === "") {
                        setFormData({ ...formData, seuil_minimum: val || 0 });
                      }
                    }}
                    className="w-full border border-gray-300 dark:border-slate-600 rounded-lg p-3 focus:ring-2 focus:ring-green-500 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 transition-colors shadow-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2 transition-colors">
                    ⚖️ Poids <span className="text-red-500">*</span>
                  </label>
                  <div className="flex gap-2">
                    <div className="flex-1 relative">
                      <input
                        type="number"
                        step="0.001"
                        value={displayWeight}
                        onChange={(e) => setDisplayWeight(e.target.value)}
                        placeholder={`Saisir en ${selectedWeightUnit}...`}
                        className="w-full border border-gray-300 dark:border-slate-600 rounded-lg p-3 focus:ring-2 focus:ring-blue-500 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 transition-colors shadow-sm font-bold"
                        required
                        min="0.001"
                      />
                    </div>
                    <select
                      value={selectedWeightUnit}
                      onChange={(e) => setSelectedWeightUnit(e.target.value)}
                      className="w-24 border border-gray-300 dark:border-slate-600 rounded-lg p-3 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold focus:ring-2 focus:ring-blue-500 outline-none transition-all cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700"
                    >
                      <option value="kg">kg</option>
                      <option value="g">g</option>
                      <option value="l">l</option>
                      <option value="cl">cl</option>
                      <option value="ml">ml</option>
                    </select>
                  </div>
                  <div className="mt-2 flex items-center justify-between px-1">
                    <p className="text-[10px] text-slate-400 font-medium italic">
                      L'unité est convertie auto en KG pour la logistique.
                    </p>
                    {displayWeight && selectedWeightUnit !== 'kg' && (
                      <div className="flex items-center gap-1.5 px-2 py-0.5 bg-indigo-50 dark:bg-indigo-900/30 rounded-full border border-indigo-100 dark:border-indigo-800/50">
                        <span className="relative flex h-1.5 w-1.5">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-indigo-500"></span>
                        </span>
                        <p className="text-[10px] font-black text-indigo-600 dark:text-indigo-400">
                          {formData.poids_unitaire.toFixed(3)} kg
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Champ d'upload d'image */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2 transition-colors">
                  Image du Produit
                </label>
                <div className="space-y-4">
                  {/* Aperçu de l'image */}
                  {imagePreview && (
                    <div className="relative w-full h-64 border border-gray-200 dark:border-slate-700 rounded-xl overflow-hidden bg-white shadow-inner transition-colors">
                      <img
                        src={imagePreview}
                        alt="Aperçu"
                        className="w-full h-full object-contain p-6 product-image-blending"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setFormData({ ...formData, image: null });
                          setImagePreview(null);
                          // Si on modifie un produit avec une image existante, marquer pour suppression
                          if (editingProduct && editingProduct.image) {
                            setDeleteImage(true);
                          }
                        }}
                        className="absolute top-3 right-3 bg-red-500 text-white rounded-full w-10 h-10 flex items-center justify-center hover:bg-red-600 transition-colors shadow-lg"
                        title="Supprimer l'image"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  )}

                  {/* Input file */}
                  <div className="flex flex-col sm:flex-row gap-3">
                    <div className="flex-1">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageChange}
                        className="w-full border border-gray-300 dark:border-slate-600 rounded-lg p-3 focus:ring-2 focus:ring-green-500 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 transition-colors shadow-sm file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-green-50 file:text-green-700 hover:file:bg-green-100"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowPhotoCapturer(true)}
                      className="flex-shrink-0 flex items-center justify-center gap-2 px-6 py-3 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-800/50 transition-all border border-indigo-200 dark:border-indigo-800/50 font-bold text-sm"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      Prendre Photo
                    </button>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Formats acceptés: JPG, PNG, GIF, WEBP (max 5MB)
                  </p>
                </div>
              </div>

              {/* Visibilité Marketplace */}
              <div className="bg-blue-50/50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-800/30 p-4 rounded-xl transition-all">
                <label className="flex items-center justify-between cursor-pointer group">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg transition-colors ${formData.visibleMarketplace ? 'bg-blue-100 text-blue-600' : 'bg-slate-100 text-slate-400'}`}>
                      <ShoppingBagIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-800 dark:text-slate-200">Visibilité sur le Marketplace</p>
                      <p className="text-xs text-slate-500">
                        {formData.visibleMarketplace 
                          ? "Le produit apparaîtra dans la boutique client" 
                          : "Le produit sera masqué de la boutique client"}
                      </p>
                    </div>
                  </div>
                  <div className="relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ring-2 ring-transparent focus:ring-blue-500">
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={formData.visibleMarketplace}
                      onChange={(e) => setFormData({ ...formData, visibleMarketplace: e.target.checked })}
                    />
                    <span
                      className={`${
                        formData.visibleMarketplace ? 'bg-blue-600' : 'bg-gray-200 dark:bg-slate-600'
                      } absolute inset-0 rounded-full transition-colors`}
                    />
                    <span
                      className={`${
                        formData.visibleMarketplace ? 'translate-x-6' : 'translate-x-1'
                      } inline-block h-4 w-4 transform rounded-full bg-white transition-transform`}
                    />
                  </div>
                </label>
              </div>

              <div className="space-y-4 border-l-2 border-green-500 pl-4 bg-gray-50/50 dark:bg-slate-900/30 p-4 rounded-r-xl">
                <h4 className="text-xs font-bold text-green-700 uppercase tracking-widest">Classification en Rayon (3 Niveaux)</h4>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <SmartSearch
                      label="Niveau 1 (Rayon)"
                      value={formData.mainCategory}
                      onChange={(value) => handleCategoryChangeWithLots(value, '', value)}
                      options={categories.filter(c => !c.parent)}
                      placeholder="Choisir le rayon..."
                      allowCreate={false}
                    />
                    {formData.mainCategory && !formData.subCategory && !isLeafCategory(formData.mainCategory) && (
                      <p className="mt-1 text-[10px] text-amber-600 font-bold animate-pulse">
                        ⚠️ Ce rayon a des divisions, veuillez en choisir une.
                      </p>
                    )}
                  </div>

                  <div>
                    <SmartSearch
                      label="Niveau 2 (Division)"
                      value={formData.subCategory || ''}
                      onChange={(value) => handleCategoryChangeWithLots(formData.mainCategory, value, value || formData.mainCategory)}
                      options={categories.filter(c => {
                        const parentId = (c.parent && typeof c.parent === 'object') ? c.parent._id : c.parent;
                        return parentId === formData.mainCategory && formData.mainCategory !== '';
                      })}
                      placeholder="Choisir la division..."

                      disabled={!formData.mainCategory}
                      allowCreate={false}
                    />
                    {formData.subCategory && formData.categorie === formData.subCategory && !isLeafCategory(formData.subCategory) && (
                      <p className="mt-1 text-[10px] text-amber-600 font-bold animate-pulse">
                        ⚠️ Cette division a des segments, veuillez en choisir un.
                      </p>
                    )}
                  </div>

                  <div>
                    <SmartSearch
                      label="Niveau 3 (Segment)"
                      value={(formData.categorie !== formData.subCategory && formData.categorie !== formData.mainCategory) ? formData.categorie : ''}
                      onChange={(value) => handleCategoryChangeWithLots(formData.mainCategory, formData.subCategory, value || formData.subCategory || formData.mainCategory)}
                      options={categories.filter(c => {
                        const parentId = (c.parent && typeof c.parent === 'object') ? c.parent._id : c.parent;
                        return parentId === formData.subCategory && formData.subCategory !== '';
                      })}
                      placeholder="Choisir le segment..."

                      disabled={!formData.subCategory}
                      allowCreate={false}
                    />
                    {formData.categorie && (formData.categorie !== formData.subCategory && formData.categorie !== formData.mainCategory) && !isLeafCategory(formData.categorie) && (
                      <p className="mt-1 text-[10px] text-amber-600 font-bold animate-pulse">
                        ⚠️ Veuillez choisir un niveau encore plus précis.
                      </p>
                    )}
                  </div>
                </div>

              </div>


              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <SmartSearch
                    label="Format (optionnel)"
                    value={formData.format || ''}
                    onChange={(value) => setFormData({ ...formData, format: value })}
                    options={formats || []}
                    placeholder="Rechercher un format..."
                    allowCreate={false}
                  />
                  <button
                    type="button"
                    onClick={() => setShowFormatModal(true)}
                    className="mt-2 w-full px-3 py-2 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-lg hover:bg-green-200 dark:hover:bg-green-800/50 transition-colors font-medium text-sm border border-transparent dark:border-green-800/50"
                    title="Ajouter un format"
                  >
                    + Créer un nouveau format
                  </button>
                </div>
                <div className="hidden md:block"></div>
              </div>



              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <SmartSearch
                    label="Marque"
                    value={formData.marque}
                    onChange={(value) => setFormData({ ...formData, marque: value })}
                    options={marques}
                    placeholder="Rechercher une marque..."
                    allowCreate={false}
                  />
                  <button
                    type="button"
                    onClick={() => setShowMarqueModal(true)}
                    className="mt-2 w-full px-3 py-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors font-medium text-sm"
                    title="Ajouter une marque"
                  >
                    + Créer une nouvelle marque
                  </button>
                </div>

                <div>
                  <SmartSearch
                    label="Unité"
                    value={formData.unite}
                    onChange={(value) => setFormData({ ...formData, unite: value })}
                    options={unites}
                    placeholder="Rechercher une unité..."
                    allowCreate={false}
                  />
                  <button
                    type="button"
                    onClick={() => setShowUniteModal(true)}
                    className="mt-2 w-full px-3 py-2 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-lg hover:bg-green-200 dark:hover:bg-green-800/50 transition-colors font-medium text-sm border border-transparent dark:border-green-800/50"
                    title="Ajouter une unité"
                  >
                    + Créer une nouvelle unité
                  </button>
                </div>
              </div>

              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2 transition-colors">
                  Lots (optionnel)
                </label>
                <div className="space-y-3">
                  {/* Lots sélectionnés */}
                  {formData.lots.length > 0 && (
                    <div className="bg-gray-50 dark:bg-slate-900/50 rounded-lg p-3 transition-colors">
                      <p className="text-sm font-medium text-gray-700 dark:text-slate-300 mb-2 transition-colors">Lots sélectionnés:</p>
                      <div className="flex flex-wrap gap-2">
                        {formData.lots.map((lotId) => {
                          const lot = lots.find(l => l._id === lotId);
                          return lot ? (
                            <span
                              key={lotId}
                              className="inline-flex items-center gap-1 px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm"
                            >
                              {lot.nom} (×{lot.quantite_unitaire})
                              <button
                                type="button"
                                onClick={() => {
                                  setFormData({
                                    ...formData,
                                    lots: formData.lots.filter(id => id !== lotId)
                                  });
                                }}
                                className="ml-1 text-green-600 hover:text-green-800"
                              >
                                ×
                              </button>
                            </span>
                          ) : null;
                        })}
                      </div>
                    </div>
                  )}

                  {/* Recherche intelligente pour ajouter des lots */}
                  <SmartSearch
                    value=""
                    onChange={(lotId) => {
                      if (lotId && !formData.lots.includes(lotId)) {
                        setFormData({
                          ...formData,
                          lots: [...formData.lots, lotId]
                        });
                      }
                    }}
                    options={availableLotsForSelectedCategory.filter(lot => !formData.lots.includes(lot._id))}
                    placeholder="Rechercher un lot..."
                    allowCreate={false}
                  />

                  <button
                    type="button"
                    onClick={() => setShowLotModal(true)}
                    className="w-full px-3 py-2 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-lg hover:bg-green-200 dark:hover:bg-green-800/50 transition-colors font-medium text-sm border border-transparent dark:border-green-800/50"
                    title="Créer un nouveau lot"
                  >
                    + Créer un nouveau lot
                  </button>

                  {formData.lots.length > 0 && (
                    <div className="bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800/50 rounded-lg p-3 transition-colors">
                      <p className="text-sm text-blue-800 dark:text-blue-300">
                        <strong>💡 Avantage:</strong> Ce produit pourra être géré avec plusieurs types de lots.
                        Exemple: Pack 6, Pack 12, Carton 24, etc.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row justify-end gap-3 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="w-full sm:w-auto px-6 py-2.5 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors font-medium order-2 sm:order-1"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="w-full sm:w-auto px-6 py-2.5 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-lg hover:from-green-700 hover:to-emerald-700 transition-all shadow-lg font-medium order-1 sm:order-2"
                >
                  {editingProduct ? 'Mettre à jour' : 'Ajouter'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Camera Capture Modal */}
      <PhotoCapturer
        isOpen={showPhotoCapturer}
        onClose={() => setShowPhotoCapturer(false)}
        onCapture={handlePhotoCapture}
      />

      {/* 🆕 Category Manager Modal */}
      <Modal
        isOpen={showCategorieModal}
        onClose={() => { setShowCategorieModal(false); setNewCategorie(''); }}
        title="Ajouter une Catégorie"
        size="sm"
      >
        <form onSubmit={handleAddCategorie} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2 transition-colors">
              Nom de la catégorie <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={newCategorie.nom}
              onChange={(e) => setNewCategorie({ ...newCategorie, nom: e.target.value })}
              className="w-full border border-gray-300 dark:border-slate-600 rounded-lg p-3 focus:ring-2 focus:ring-green-500 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 transition-colors shadow-sm mb-4"
              placeholder="Ex: Boissons, Alimentaire..."
              required
              autoFocus
            />

            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2 transition-colors">
              Catégorie Parente (Optionnel pour L2)
            </label>
            <select
              value={newCategorie.parent}
              onChange={(e) => setNewCategorie({ ...newCategorie, parent: e.target.value })}
              className="w-full border border-gray-300 dark:border-slate-600 rounded-lg p-3 focus:ring-2 focus:ring-green-500 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 transition-colors shadow-sm"
            >
              <option value="">-- Aucune (Catégorie Principale L1) --</option>
              {categories.filter(c => !c.parent).map(cat => (
                <option key={cat._id} value={cat._id}>{cat.nom}</option>
              ))}
            </select>
            <p className="mt-2 text-xs text-gray-500 dark:text-slate-400">
              Laissez vide pour créer une catégorie principale. Sélectionnez une catégorie pour en faire une sous-catégorie.
            </p>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-slate-700 transition-colors">
            <button
              type="button"
              onClick={() => { setShowCategorieModal(false); setNewCategorie(''); }}
              className="px-6 py-2 text-gray-700 dark:text-slate-300 bg-gray-100 dark:bg-slate-700 rounded-lg hover:bg-gray-200 dark:hover:bg-slate-600 transition-colors font-medium border border-transparent dark:border-slate-600"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-lg hover:from-green-700 hover:to-emerald-700 transition-all shadow-lg font-medium shadow-emerald-500/20"
            >
              Ajouter
            </button>
          </div>
        </form>
      </Modal>

      {/* Quick Add Marque Modal */}
      <Modal
        isOpen={showMarqueModal}
        onClose={() => { setShowMarqueModal(false); setNewMarque(''); }}
        title="Ajouter une Marque"
        size="sm"
      >
        <form onSubmit={handleAddMarque} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2 transition-colors">
              Nom de la marque <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={newMarque}
              onChange={(e) => setNewMarque(e.target.value)}
              className="w-full border border-gray-300 dark:border-slate-600 rounded-lg p-3 focus:ring-2 focus:ring-green-500 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 transition-colors shadow-sm"
              placeholder="Ex: Coca-Cola, Pepsi..."
              required
              autoFocus
            />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-slate-700 transition-colors">
            <button
              type="button"
              onClick={() => { setShowMarqueModal(false); setNewMarque(''); }}
              className="px-6 py-2 text-gray-700 dark:text-slate-300 bg-gray-100 dark:bg-slate-700 rounded-lg hover:bg-gray-200 dark:hover:bg-slate-600 transition-colors font-medium border border-transparent dark:border-slate-600"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-lg hover:from-green-700 hover:to-emerald-700 transition-all shadow-lg font-medium shadow-emerald-500/20"
            >
              Ajouter
            </button>
          </div>
        </form>
      </Modal>

      {/* Quick Add Unité Modal */}
      <Modal
        isOpen={showUniteModal}
        onClose={() => { setShowUniteModal(false); setNewUnite({ nom: '', symbole: '' }); }}
        title="Ajouter une Unité"
        size="sm"
      >
        <form onSubmit={handleAddUnite} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2 transition-colors">
              Nom de l'unité <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={newUnite.nom}
              onChange={(e) => setNewUnite({ ...newUnite, nom: e.target.value })}
              className="w-full border border-gray-300 dark:border-slate-600 rounded-lg p-3 focus:ring-2 focus:ring-green-500 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 transition-colors shadow-sm"
              placeholder="Ex: Kilogramme, Litre, Pièce..."
              required
              autoFocus
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2 transition-colors">
              Symbole <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={newUnite.symbole}
              onChange={(e) => setNewUnite({ ...newUnite, symbole: e.target.value })}
              className="w-full border border-gray-300 dark:border-slate-600 rounded-lg p-3 focus:ring-2 focus:ring-green-500 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 transition-colors shadow-sm"
              placeholder="Ex: kg, L, pcs..."
              required
            />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-slate-700 transition-colors">
            <button
              type="button"
              onClick={() => { setShowUniteModal(false); setNewUnite({ nom: '', symbole: '' }); }}
              className="px-6 py-2 text-gray-700 dark:text-slate-300 bg-gray-100 dark:bg-slate-700 rounded-lg hover:bg-gray-200 dark:hover:bg-slate-600 transition-colors font-medium border border-transparent dark:border-slate-600"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-lg hover:from-green-700 hover:to-emerald-700 transition-all shadow-lg font-medium shadow-emerald-500/20"
            >
              Ajouter
            </button>
          </div>
        </form>
      </Modal>

      {/* 🆕 Category Manager Modal */}
      <CategoryManager
        isOpen={showCategoryManager}
        onClose={() => setShowCategoryManager(false)}
        onRefresh={onRefreshCategories}
        selectedProductCount={selectedProductIds.length}
        onBulkMove={handleBulkUpdateCategory}
        isSelectionMode={isSelectionMode}
        setIsSelectionMode={setIsSelectionMode}
      />

      <CategoryLotManager
        isOpen={showLotManager && lotManagerMode === 'category'}
        onClose={() => setShowLotManager(false)}
        onSwitchToFormat={() => setLotManagerMode('format')}
        onRefresh={onRefreshCategories}
        lots={lots}
        onAddLot={onAddLot}
      />

      <FormatLotManager
        isOpen={showLotManager && lotManagerMode === 'format'}
        onClose={() => setShowLotManager(false)}
        onSwitchToCategory={() => setLotManagerMode('category')}
        lots={lots}
        formats={formats}
        products={products}
        onAddLot={onAddLot}
        onRefresh={onRefreshCategories}
      />

      {/* 🆕 Bulk Edit Modal */}
      <Modal
        isOpen={showBulkEditModal}
        onClose={() => setShowBulkEditModal(false)}
        title={`Modifier ${selectedProductIds.length} produits en masse`}
        size="lg"
      >
        <form onSubmit={handleBulkUpdateSubmit} className="space-y-6">
          <p className="text-sm text-amber-600 bg-amber-50 dark:bg-amber-900/20 p-3 rounded-lg border border-amber-100 dark:border-amber-800/50">
            Cochez les champs que vous souhaitez mettre à jour pour tous les produits sélectionnés.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Marque */}
            <div className="space-y-2 p-3 rounded-xl border border-gray-100 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-900/30">
              <label className="flex items-center gap-2 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={bulkEditData.fieldsToUpdate.marque}
                  onChange={(e) => setBulkEditData({
                    ...bulkEditData,
                    fieldsToUpdate: { ...bulkEditData.fieldsToUpdate, marque: e.target.checked }
                  })}
                  className="w-5 h-5 rounded border-gray-300 text-amber-600 focus:ring-amber-500"
                />
                <span className="text-sm font-bold text-gray-900 dark:text-slate-200 group-hover:text-amber-600 transition-colors">Modifier la Marque</span>
              </label>
              {bulkEditData.fieldsToUpdate.marque && (
                <div className="animate-in slide-in-from-top-2 duration-200">
                  <SmartSearch
                    value={bulkEditData.marque}
                    onChange={(val) => setBulkEditData({ ...bulkEditData, marque: val })}
                    options={marques}
                    placeholder="Choisir une marque..."
                    allowCreate={true}
                    onCreate={onAddMarque}
                  />
                </div>
              )}
            </div>

            {/* Unité */}
            <div className="space-y-2 p-3 rounded-xl border border-gray-100 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-900/30">
              <label className="flex items-center gap-2 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={bulkEditData.fieldsToUpdate.unite}
                  onChange={(e) => setBulkEditData({
                    ...bulkEditData,
                    fieldsToUpdate: { ...bulkEditData.fieldsToUpdate, unite: e.target.checked }
                  })}
                  className="w-5 h-5 rounded border-gray-300 text-amber-600 focus:ring-amber-500"
                />
                <span className="text-sm font-bold text-gray-900 dark:text-slate-200 group-hover:text-amber-600 transition-colors">Modifier l'Unité</span>
              </label>
              {bulkEditData.fieldsToUpdate.unite && (
                <div className="animate-in slide-in-from-top-2 duration-200">
                  <SmartSearch
                    value={bulkEditData.unite}
                    onChange={(val) => setBulkEditData({ ...bulkEditData, unite: val })}
                    options={unites}
                    placeholder="Choisir une unité..."
                    allowCreate={true}
                    onCreate={onAddUnite}
                  />
                </div>
              )}
            </div>

            {/* Format */}
            <div className="space-y-2 p-3 rounded-xl border border-gray-100 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-900/30">
              <label className="flex items-center gap-2 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={bulkEditData.fieldsToUpdate.format}
                  onChange={(e) => setBulkEditData({
                    ...bulkEditData,
                    fieldsToUpdate: { ...bulkEditData.fieldsToUpdate, format: e.target.checked }
                  })}
                  className="w-5 h-5 rounded border-gray-300 text-amber-600 focus:ring-amber-500"
                />
                <span className="text-sm font-bold text-gray-900 dark:text-slate-200 group-hover:text-amber-600 transition-colors">Modifier le Format</span>
              </label>
              {bulkEditData.fieldsToUpdate.format && (
                <div className="animate-in slide-in-from-top-2 duration-200">
                  <SmartSearch
                    value={bulkEditData.format}
                    onChange={(val) => setBulkEditData({ ...bulkEditData, format: val })}
                    options={formats}
                    placeholder="Choisir un format..."
                    allowCreate={true}
                    onCreate={onAddFormat}
                  />
                </div>
              )}
            </div>

            {/* Prix de référence */}
            <div className="space-y-2 p-3 rounded-xl border border-gray-100 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-900/30">
              <label className="flex items-center gap-2 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={bulkEditData.fieldsToUpdate.prix_reference}
                  onChange={(e) => setBulkEditData({
                    ...bulkEditData,
                    fieldsToUpdate: { ...bulkEditData.fieldsToUpdate, prix_reference: e.target.checked }
                  })}
                  className="w-5 h-5 rounded border-gray-300 text-amber-600 focus:ring-amber-500"
                />
                <span className="text-sm font-bold text-gray-900 dark:text-slate-200 group-hover:text-amber-600 transition-colors">Modifier le Prix (DT)</span>
              </label>
              {bulkEditData.fieldsToUpdate.prix_reference && (
                <input
                  type="number"
                  step="0.001"
                  value={bulkEditData.prix_reference}
                  onChange={(e) => setBulkEditData({ ...bulkEditData, prix_reference: e.target.value })}
                  className="w-full border border-gray-300 dark:border-slate-600 rounded-lg p-2.5 bg-white dark:bg-slate-800 text-sm animate-in slide-in-from-top-2 duration-200"
                  placeholder="Ex: 2.500"
                />
              )}
            </div>

            {/* Poids Unitaire */}
            <div className="space-y-2 p-3 rounded-xl border border-gray-100 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-900/30">
              <label className="flex items-center gap-2 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={bulkEditData.fieldsToUpdate.poids_unitaire}
                  onChange={(e) => setBulkEditData({
                    ...bulkEditData,
                    fieldsToUpdate: { ...bulkEditData.fieldsToUpdate, poids_unitaire: e.target.checked }
                  })}
                  className="w-5 h-5 rounded border-gray-300 text-amber-600 focus:ring-amber-500"
                />
                <span className="text-sm font-bold text-gray-900 dark:text-slate-200 group-hover:text-amber-600 transition-colors">Modifier le Poids</span>
              </label>
              {bulkEditData.fieldsToUpdate.poids_unitaire && (
                <div className="space-y-2 animate-in slide-in-from-top-2 duration-200">
                  <div className="flex gap-2">
                    <input
                      type="number"
                      step="0.001"
                      value={bulkEditData.displayWeight}
                      onChange={(e) => setBulkEditData({ ...bulkEditData, displayWeight: e.target.value })}
                      className="flex-1 border border-gray-300 dark:border-slate-600 rounded-lg p-2 bg-white dark:bg-slate-800 text-sm font-bold"
                      placeholder={`Val (${bulkEditData.selectedWeightUnit})`}
                    />
                    <select
                      value={bulkEditData.selectedWeightUnit}
                      onChange={(e) => setBulkEditData({ ...bulkEditData, selectedWeightUnit: e.target.value })}
                      className="w-16 border border-gray-300 dark:border-slate-600 rounded-lg p-2 bg-slate-50 dark:bg-slate-700 text-xs font-bold"
                    >
                      <option value="kg">kg</option>
                      <option value="g">g</option>
                      <option value="l">l</option>
                      <option value="cl">cl</option>
                      <option value="ml">ml</option>
                    </select>
                  </div>
                  {bulkEditData.poids_unitaire > 0 && bulkEditData.selectedWeightUnit !== 'kg' && (
                    <div className="flex items-center gap-1.5 px-2 py-1 bg-amber-50 dark:bg-amber-900/20 rounded-md border border-amber-100 dark:border-amber-800/30">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                      <p className="text-[10px] font-bold text-amber-700 dark:text-amber-400">
                         = {bulkEditData.poids_unitaire.toFixed(3)} kg
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Seuil Minimum */}
            <div className="space-y-2 p-3 rounded-xl border border-gray-100 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-900/30">
              <label className="flex items-center gap-2 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={bulkEditData.fieldsToUpdate.seuil_minimum}
                  onChange={(e) => setBulkEditData({
                    ...bulkEditData,
                    fieldsToUpdate: { ...bulkEditData.fieldsToUpdate, seuil_minimum: e.target.checked }
                  })}
                  className="w-5 h-5 rounded border-gray-300 text-amber-600 focus:ring-amber-500"
                />
                <span className="text-sm font-bold text-gray-900 dark:text-slate-200 group-hover:text-amber-600 transition-colors">Modifier le Seuil Min.</span>
              </label>
              {bulkEditData.fieldsToUpdate.seuil_minimum && (
                <input
                  type="number"
                  value={bulkEditData.seuil_minimum}
                  onChange={(e) => setBulkEditData({ ...bulkEditData, seuil_minimum: e.target.value })}
                  className="w-full border border-gray-300 dark:border-slate-600 rounded-lg p-2.5 bg-white dark:bg-slate-800 text-sm animate-in slide-in-from-top-2 duration-200"
                  placeholder="Ex: 10"
                />
              )}
            </div>

            {/* Lots */}
            <div className="space-y-2 p-3 rounded-xl border border-gray-100 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-900/30">
              <label className="flex items-center gap-2 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={bulkEditData.fieldsToUpdate.lots}
                  onChange={(e) => setBulkEditData({
                    ...bulkEditData,
                    fieldsToUpdate: { ...bulkEditData.fieldsToUpdate, lots: e.target.checked }
                  })}
                  className="w-5 h-5 rounded border-gray-300 text-amber-600 focus:ring-amber-500"
                />
                <span className="text-sm font-bold text-gray-900 dark:text-slate-200 group-hover:text-amber-600 transition-colors">Gérer les Lots</span>
              </label>
              {bulkEditData.fieldsToUpdate.lots && (
                <div className="space-y-3 animate-in slide-in-from-top-2 duration-200">
                  <div className="flex bg-gray-100 dark:bg-slate-800 p-1 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setBulkEditData({ ...bulkEditData, lotsMode: 'add' })}
                      className={`flex-1 py-1 text-xs font-bold rounded-md transition-all ${bulkEditData.lotsMode === 'add' ? 'bg-white dark:bg-slate-700 text-amber-600 shadow-sm' : 'text-gray-500'}`}
                    >
                      Ajouter
                    </button>
                    <button
                      type="button"
                      onClick={() => setBulkEditData({ ...bulkEditData, lotsMode: 'set' })}
                      className={`flex-1 py-1 text-xs font-bold rounded-md transition-all ${bulkEditData.lotsMode === 'set' ? 'bg-white dark:bg-slate-700 text-amber-600 shadow-sm' : 'text-gray-500'}`}
                    >
                      Remplacer
                    </button>
                  </div>
                  <div className="max-h-32 overflow-y-auto custom-scrollbar border border-gray-200 dark:border-slate-700 rounded-lg p-2 bg-white dark:bg-slate-800">
                    {lots.map(lot => (
                      <label key={lot._id} className="flex items-center gap-2 py-1 px-2 hover:bg-gray-50 dark:hover:bg-slate-700/50 rounded cursor-pointer transition-colors">
                        <input
                          type="checkbox"
                          checked={bulkEditData.lots.includes(lot._id)}
                          onChange={(e) => {
                            const newLots = e.target.checked
                              ? [...bulkEditData.lots, lot._id]
                              : bulkEditData.lots.filter(id => id !== lot._id);
                            setBulkEditData({ ...bulkEditData, lots: newLots });
                          }}
                          className="w-4 h-4 text-amber-600"
                        />
                        <span className="text-xs text-gray-700 dark:text-slate-300">{lot.nom} ({lot.quantite_unitaire})</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-6 border-t border-gray-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setShowBulkEditModal(false)}
              className="px-6 py-2.5 text-gray-700 dark:text-slate-300 bg-gray-100 dark:bg-slate-700 rounded-lg hover:bg-gray-200 dark:hover:bg-slate-600 transition-colors font-medium border border-transparent dark:border-slate-600"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-8 py-2.5 bg-amber-500 text-white rounded-lg hover:bg-amber-600 transition-all shadow-lg shadow-amber-500/20 font-bold"
            >
              Appliquer les modifications
            </button>
          </div>
        </form>
      </Modal>

      {/* Quick Add Format Modal */}
      <Modal
        isOpen={showFormatModal}
        onClose={() => { setShowFormatModal(false); setNewFormat({ nom: '', volume: '' }); }}
        title="Ajouter un Format"
        size="sm"
      >
        <form onSubmit={handleAddFormat} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2 transition-colors">
              Nom du format <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={newFormat.nom}
              onChange={(e) => setNewFormat({ ...newFormat, nom: e.target.value })}
              className="w-full border border-gray-300 dark:border-slate-600 rounded-lg p-3 focus:ring-2 focus:ring-green-500 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 transition-colors shadow-sm"
              placeholder="Ex: 1.5L, 330ml, 2kg..."
              required
              autoFocus
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2 transition-colors">
              Volume (optionnel)
            </label>
            <input
              type="text"
              value={newFormat.volume}
              onChange={(e) => setNewFormat({ ...newFormat, volume: e.target.value })}
              className="w-full border border-gray-300 dark:border-slate-600 rounded-lg p-3 focus:ring-2 focus:ring-green-500 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 transition-colors shadow-sm"
              placeholder="Ex: 1.5, 0.33, 2..."
            />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-slate-700 transition-colors">
            <button
              type="button"
              onClick={() => { setShowFormatModal(false); setNewFormat({ nom: '', volume: '' }); }}
              className="px-6 py-2 text-gray-700 dark:text-slate-300 bg-gray-100 dark:bg-slate-700 rounded-lg hover:bg-gray-200 dark:hover:bg-slate-600 transition-colors font-medium border border-transparent dark:border-slate-600"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-lg hover:from-green-700 hover:to-emerald-700 transition-all shadow-lg font-medium shadow-emerald-500/20"
            >
              Ajouter
            </button>
          </div>
        </form>
      </Modal>

      {/* Quick Add Lot Modal */}
      <Modal
        isOpen={showLotModal}
        onClose={() => { setShowLotModal(false); setNewLot({ nom: '', quantite_unitaire: '', description: '' }); }}
        title="Ajouter un Lot"
        size="md"
      >
        <p className="text-sm text-gray-600 dark:text-slate-400 mb-4">Pour les produits vendus en pack (ex: pack de 6 bouteilles)</p>
        <form onSubmit={handleAddLot} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2 transition-colors">
              Nom du lot <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={newLot.nom}
              onChange={(e) => setNewLot({ ...newLot, nom: e.target.value })}
              className="w-full border border-gray-300 dark:border-slate-600 rounded-lg p-3 focus:ring-2 focus:ring-green-500 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 transition-colors shadow-sm"
              placeholder="Ex: Pack 6, Carton 24, Palette..."
              required
              autoFocus
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2 transition-colors">
              Quantité par lot <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              min="1"
              value={newLot.quantite_unitaire || ""}
              onChange={(e) => {
                setNewLot({ ...newLot, quantite_unitaire: e.target.value });
              }}
              className="w-full border border-gray-300 dark:border-slate-600 rounded-lg p-3 focus:ring-2 focus:ring-green-500 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 transition-colors shadow-sm"
              placeholder="Ex: 6, 12, 24..."
              required
            />
            <p className="text-xs text-gray-500 mt-1">
              💡 Nombre d'unités dans 1 lot
            </p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2 transition-colors">
              Description (optionnel)
            </label>
            <textarea
              value={newLot.description}
              onChange={(e) => setNewLot({ ...newLot, description: e.target.value })}
              className="w-full border border-gray-300 dark:border-slate-600 rounded-lg p-3 focus:ring-2 focus:ring-green-500 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 transition-colors shadow-sm"
              placeholder="Description optionnelle..."
              rows="3"
            />
          </div>
          <div className="bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800/50 rounded-lg p-3 transition-colors">
            <p className="text-sm text-blue-800 dark:text-blue-300">
              <strong>Exemple:</strong> Si vous créez un lot "Pack 6" avec quantité 6,
              alors 40 packs = 240 unités automatiquement.
            </p>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-slate-700 transition-colors">
            <button
              type="button"
              onClick={() => { setShowLotModal(false); setNewLot({ nom: '', quantite_unitaire: '', description: '' }); }}
              className="px-6 py-2 text-gray-700 dark:text-slate-300 bg-gray-100 dark:bg-slate-700 rounded-lg hover:bg-gray-200 dark:hover:bg-slate-600 transition-colors font-medium border border-transparent dark:border-slate-600"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-lg hover:from-green-700 hover:to-emerald-700 transition-all shadow-lg font-medium shadow-emerald-500/20"
            >
              Ajouter
            </button>
          </div>
        </form>
      </Modal>
  
      {/* Bulk Stock Addition Modal */}
      <Modal
        isOpen={showBulkStockModal}
        onClose={() => setShowBulkStockModal(false)}
        title={`Ajouter du Stock (${selectedProductIds.length} produits)`}
        size="md"
      >
        <form onSubmit={handleBulkAddStockSubmit} className="space-y-4">
          <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/30 p-3 rounded-lg mb-4">
            <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
              <strong>Note:</strong> Cette action ajoutera la quantité spécifiée à <strong>chaque</strong> produit sélectionné. 
              Si un lot est choisi, la conversion en unités sera appliquée selon la configuration de chaque produit.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">
                Quantité <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                required
                value={bulkStockData.quantite}
                onChange={(e) => setBulkStockData({ ...bulkStockData, quantite: e.target.value })}
                className="w-full border border-gray-300 dark:border-slate-600 rounded-lg p-2.5 focus:ring-2 focus:ring-emerald-500 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                placeholder="Ex: 50"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">
                Lot (Optionnel)
              </label>
              <select
                value={bulkStockData.lot_selectionne}
                onChange={(e) => setBulkStockData({ ...bulkStockData, lot_selectionne: e.target.value })}
                className="w-full border border-gray-300 dark:border-slate-600 rounded-lg p-2.5 focus:ring-2 focus:ring-emerald-500 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
              >
                <option value="">-- Unités Simples --</option>
                {availableLotsForSelection.map(lot => (
                  <option key={lot._id} value={lot._id}>
                    {lot.nom} (x{lot.quantite_unitaire})
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-gray-500 mt-1 italic">
                * Seuls les lots existant sur au moins un des produits sélectionnés sont affichés.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">
                Prix Unitaire (Optionnel)
              </label>
              <div className="relative">
                <input
                  type="number"
                  min="0"
                  step="0.001"
                  value={bulkStockData.prix_unitaire}
                  onChange={(e) => setBulkStockData({ ...bulkStockData, prix_unitaire: e.target.value })}
                  className="w-full border border-gray-300 dark:border-slate-600 rounded-lg p-2.5 pr-10 focus:ring-2 focus:ring-emerald-500 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                  placeholder="Ex: 2.500"
                />
                <span className="absolute right-3 top-2.5 text-gray-400">DT</span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">
                Commentaire
              </label>
              <textarea
                value={bulkStockData.commentaire}
                onChange={(e) => setBulkStockData({ ...bulkStockData, commentaire: e.target.value })}
                className="w-full border border-gray-300 dark:border-slate-600 rounded-lg p-2.5 focus:ring-2 focus:ring-emerald-500 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                rows="2"
                placeholder="Ex: Arrivage fournisseur..."
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-6 border-t border-gray-100 dark:border-slate-700 mt-4">
            <button
              type="button"
              onClick={() => setShowBulkStockModal(false)}
              className="px-5 py-2 text-gray-700 dark:text-slate-300 bg-gray-100 dark:bg-slate-700 rounded-lg hover:bg-gray-200 dark:hover:bg-slate-600 transition-colors font-medium"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-lg hover:from-emerald-700 hover:to-teal-700 transition-all shadow-lg shadow-emerald-500/20 font-medium"
            >
              Appliquer sur {selectedProductIds.length} produits
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal d'affichage de l'image en grand */}
      {showImageModal && selectedImage && createPortal(
        <div
          className="fixed inset-0 bg-black/90 flex items-center justify-center z-[9999] p-4 animate-in fade-in duration-200"
          onClick={() => setShowImageModal(false)}
        >
          <div className="relative max-w-5xl w-full max-h-[90vh] animate-in zoom-in-95 duration-200">
            {/* Bouton fermer */}
            <button
              onClick={() => setShowImageModal(false)}
              className="absolute -top-12 right-0 text-white hover:text-gray-300 transition-colors"
            >
              <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            {/* Nom du produit */}
            <div className="absolute -top-12 left-0 text-white text-xl font-semibold">
              {selectedImage.nom}
            </div>

            {/* Image */}
            <div className="rounded-2xl overflow-hidden product-image-modal-bg">
              <img
                src={selectedImage.url}
                alt={selectedImage.nom}
                className="w-full h-auto max-h-[85vh] object-contain p-8 product-image"
                onClick={(e) => e.stopPropagation()}
              />
            </div>

            {/* Instructions */}
            <div className="text-center text-white/70 text-sm mt-4">
              Cliquez n'importe où pour fermer
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* 🆕 Scanner QR/Code-barres */}
      <BarcodeScanner
        isOpen={showBarcodeScanner}
        onClose={() => setShowBarcodeScanner(false)}
        onDetected={(code) => {
          setFormData(prev => ({ ...prev, code_barre: code }));
          handleBarcodeLookup(code);
          setShowBarcodeScanner(false);
        }}
        title="Scanner le produit"
      />
    </div>
  );
}

