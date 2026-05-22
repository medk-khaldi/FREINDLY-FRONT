import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import MarketplaceNavbar from '../components/MarketplaceNavbar';
import ProductCard from '../components/ProductCard';
import ProductCardSkeleton from '../components/skeletons/ProductCardSkeleton';
import { getAllCategories } from '../services/categorieService';
import { getAllProducts } from '../services/productService';
import MarketplaceFooter from '../components/MarketplaceFooter';
import '../styles/Marketplace.css';

const CategoryPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const categoryId = searchParams.get('category');
  const searchQuery = searchParams.get('q');
  
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [sortOption, setSortOption] = useState('pertinence');
  const [selectedBrands, setSelectedBrands] = useState([]);
  
  const [currentPage, setCurrentPage] = useState(1);
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const ITEMS_PER_PAGE = 24;

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [categoryId, searchQuery, selectedBrands, sortOption]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [catsRes, prodsRes] = await Promise.all([
          getAllCategories(),
          getAllProducts()
        ]);
        setCategories(catsRes || []);
        setProducts(prodsRes || []);
      } catch (err) {
        console.error("Erreur de chargement:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Helper to check if a product belongs to the selected category or its subcategories
  const isCategoryMatch = (productCatId, filterCatId, allCats) => {
    if (!filterCatId || filterCatId === 'all') return true;
    if (!productCatId) return false;
    let currentId = typeof productCatId === 'object' ? productCatId._id : productCatId;
    while (currentId) {
      if (currentId === filterCatId) return true;
      const currentCat = allCats.find(c => c._id === currentId);
      if (!currentCat || !currentCat.parent) break;
      currentId = typeof currentCat.parent === 'object' ? currentCat.parent._id : currentCat.parent;
    }
    return false;
  };

  // Filter products by category AND search query
  const categoryProducts = useMemo(() => {
    let filtered = products;
    
    // Category filter
    if (categoryId && categoryId !== 'all') {
      filtered = filtered.filter(p => isCategoryMatch(p.categorie, categoryId, categories));
    }
    
    // Search query filter
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(p => 
        p.nom.toLowerCase().includes(q) || 
        (p.marque?.nom && p.marque.nom.toLowerCase().includes(q))
      );
    }
    
    return filtered;
  }, [products, categoryId, searchQuery, categories]);

  // Extract available brands from the category products
  const availableBrands = useMemo(() => {
    const brandsMap = new Map();
    categoryProducts.forEach(p => {
      if (p.marque) {
        const brandId = p.marque._id || p.marque;
        const brandName = p.marque.nom || 'Inconnue';
        brandsMap.set(brandId, brandName);
      }
    });
    return Array.from(brandsMap.entries()).map(([id, nom]) => ({ id, nom })).sort((a, b) => a.nom.localeCompare(b.nom));
  }, [categoryProducts]);

  // Handle Brand Toggle
  const handleBrandToggle = (brandId) => {
    setSelectedBrands(prev => 
      prev.includes(brandId) ? prev.filter(id => id !== brandId) : [...prev, brandId]
    );
  };

  // Final filtered & sorted products
  const finalProducts = useMemo(() => {
    let filtered = categoryProducts;
    
    if (selectedBrands.length > 0) {
      filtered = filtered.filter(p => {
        const brandId = p.marque?._id || p.marque;
        return selectedBrands.includes(brandId);
      });
    }

    return [...filtered].sort((a, b) => {
      const priceA = a.prix_reference || a.prix || 0;
      const priceB = b.prix_reference || b.prix || 0;
      
      switch (sortOption) {
        case 'prix-asc': return priceA - priceB;
        case 'prix-desc': return priceB - priceA;
        case 'nom-az': return (a.nom || '').localeCompare(b.nom || '');
        case 'plus-recents': return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
        case 'meilleures-ventes': return (b.nombreAvis || 0) - (a.nombreAvis || 0);
        default: // pertinence: in-stock first, then by name
          const aOut = a.stockDisponible === 0 ? 1 : 0;
          const bOut = b.stockDisponible === 0 ? 1 : 0;
          if (aOut !== bOut) return aOut - bOut;
          return (a.nom || '').localeCompare(b.nom || '');
      }
    });
  }, [categoryProducts, selectedBrands, sortOption]);

  // Pagination Calculations
  const totalPages = Math.ceil(finalProducts.length / ITEMS_PER_PAGE);
  const currentProducts = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return finalProducts.slice(start, start + ITEMS_PER_PAGE);
  }, [finalProducts, currentPage]);

  // Find current category details
  const currentCategory = useMemo(() => {
    return categories.find(c => c._id === categoryId) || null;
  }, [categories, categoryId]);

  // Build Breadcrumbs
  const breadcrumbs = useMemo(() => {
    if (!currentCategory) return [];
    const trail = [];
    let current = currentCategory;
    while (current) {
      trail.unshift(current);
      const parentId = typeof current.parent === 'object' ? current.parent?._id : current.parent;
      current = categories.find(c => c._id === parentId);
    }
    return trail;
  }, [currentCategory, categories]);

  // Determine Subcategories to show in the sidebar
  const sidebarCategories = useMemo(() => {
    if (!currentCategory) return categories.filter(c => !c.parent); // return L1 if no category
    
    // Find children of current category
    const children = categories.filter(c => {
      const parentId = typeof c.parent === 'object' ? c.parent?._id : c.parent;
      return parentId === currentCategory._id;
    });

    if (children.length > 0) return children;

    // If no children (it's a leaf), return siblings
    const currentParentId = typeof currentCategory.parent === 'object' ? currentCategory.parent?._id : currentCategory.parent;
    return categories.filter(c => {
      const pId = typeof c.parent === 'object' ? c.parent?._id : c.parent;
      return pId === currentParentId;
    });
  }, [currentCategory, categories]);

  if (loading) {
    return (
      <div className="marketplace-body min-h-screen flex flex-col">
        <MarketplaceNavbar />
        <main className="flex-grow">
          <div className="container mx-auto px-4 py-8 mt-20">
            <div className="flex flex-col md:flex-row gap-8">
              <aside className="w-full md:w-64 flex-shrink-0">
                <div className="h-64 skeleton-pulse rounded-xl mb-6"></div>
                <div className="h-48 skeleton-pulse rounded-xl"></div>
              </aside>
              <div className="flex-1">
                <div className="h-20 skeleton-pulse rounded-xl mb-6"></div>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {[...Array(8)].map((_, i) => (
                    <ProductCardSkeleton key={i} />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </main>
        <MarketplaceFooter />
      </div>
    );
  }

  return (
    <div className="marketplace-body min-h-screen flex flex-col bg-gray-50">
      <MarketplaceNavbar />
      
      <div className="flex-grow">
        <div className="container mx-auto px-4 py-8">
          {/* Breadcrumbs */}
          <nav className="flex items-center gap-2 mb-8 bg-white px-5 py-3 rounded-2xl shadow-sm border border-gray-100 overflow-x-auto whitespace-nowrap custom-scrollbar">
            <Link to="/" className="flex items-center gap-2 text-gray-500 hover:text-blue-600 font-bold text-[13px] transition-all group">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-gray-400 group-hover:text-blue-600 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
              Accueil
            </Link>
            
            {breadcrumbs.map((crumb, idx) => {
              const isLast = idx === breadcrumbs.length - 1;
              return (
                <React.Fragment key={crumb._id}>
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 text-gray-300 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                  {isLast ? (
                    <span className="text-blue-900 font-black text-[13px] bg-blue-50 px-3 py-1.5 rounded-xl border border-blue-100 tracking-wide">
                      {crumb.nom}
                    </span>
                  ) : (
                    <Link to={`/search?category=${crumb._id}`} className="text-gray-500 hover:text-blue-600 font-bold text-[13px] transition-colors">
                      {crumb.nom}
                    </Link>
                  )}
                </React.Fragment>
              );
            })}
          </nav>

          <div className="flex flex-col md:flex-row gap-8 relative">
            {/* Mobile Filter Toggle */}
            <div className="md:hidden mb-4 flex gap-3">
              <button 
                onClick={() => setShowMobileFilters(true)}
                className="flex-1 flex items-center justify-center gap-2 bg-white border-2 border-blue-50 py-3.5 rounded-2xl font-bold text-blue-600 shadow-sm shadow-blue-100/50 active:scale-95 transition-all"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                </svg>
                Filtrer & Trier
              </button>
            </div>

            {/* Left Sidebar (Responsive Overlay on Mobile) */}
            <aside className={`fixed inset-0 z-[4000] md:relative md:inset-auto md:z-auto md:w-64 transition-all duration-300 ${showMobileFilters ? 'visible' : 'invisible md:visible'}`}>
              {/* Backdrop */}
              <div 
                className={`absolute inset-0 bg-black/50 backdrop-blur-sm md:hidden transition-opacity duration-300 ${showMobileFilters ? 'opacity-100' : 'opacity-0'}`}
                onClick={() => setShowMobileFilters(false)}
              ></div>
              
              {/* Sidebar Content */}
              <div className={`absolute left-0 top-0 bottom-0 w-85 max-w-[85vw] bg-white md:bg-transparent px-5 py-6 md:p-0 overflow-y-auto md:overflow-visible md:w-64 md:relative md:inset-auto md:translate-x-0 transition-transform duration-300 shadow-2xl md:shadow-none ${showMobileFilters ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
                <div className="flex items-center justify-between mb-8 md:hidden">
                  <h2 className="text-2xl font-black text-gray-900">Filtres</h2>
                  <button onClick={() => setShowMobileFilters(false)} className="w-10 h-10 flex items-center justify-center bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-full transition-colors">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>
                  </button>
                </div>
              {/* Categories Menu */}
              <div className="bg-white md:rounded-2xl md:shadow-sm md:border md:border-gray-200 md:p-5 mb-8">
                <h3 className="text-lg font-black text-gray-900 mb-3 pb-3 border-b border-gray-100">
                  {currentCategory ? (sidebarCategories.some(c => c.parent === currentCategory._id || c.parent?._id === currentCategory._id) ? 'Sous-catégories' : 'Même Rayon') : 'Toutes les catégories'}
                </h3>
                <ul className="flex flex-col">
                  {sidebarCategories.map(cat => (
                    <li key={cat._id} className="border-b border-gray-50 last:border-0">
                      <Link 
                        to={`/search?category=${cat._id}`}
                        className={`flex items-center justify-between py-3.5 w-full transition-colors ${cat._id === categoryId ? 'text-blue-600 font-black' : 'text-gray-700 hover:text-blue-600'}`}
                      >
                        <span className="text-[15px]">{cat.nom}</span>
                        <svg className={`w-4 h-4 ${cat._id === categoryId ? 'text-blue-600' : 'text-gray-300'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" /></svg>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Brands Filter */}
              {availableBrands.length > 0 && (
                <div className="bg-white md:rounded-2xl md:shadow-sm md:border md:border-gray-200 md:p-5 mb-8">
                  <h3 className="text-lg font-black text-gray-900 mb-3 pb-3 border-b border-gray-100">Marque</h3>
                  <div className="flex flex-col max-h-60 overflow-y-auto custom-scrollbar pr-2">
                    {availableBrands.map(brand => (
                      <label key={brand.id} className="flex items-center gap-3 py-2.5 border-b border-gray-50 last:border-0 cursor-pointer group">
                        <div className="flex items-center">
                          <input 
                            type="checkbox" 
                            id={`brand-${brand.id}`}
                            className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 focus:ring-2 cursor-pointer"
                            checked={selectedBrands.includes(brand.id)}
                            onChange={() => handleBrandToggle(brand.id)}
                          />
                        </div>
                        <span className={`text-[14px] transition-colors ${selectedBrands.includes(brand.id) ? 'text-blue-600 font-bold' : 'text-gray-700 group-hover:text-blue-600'}`}>
                          {brand.nom}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* Mobile Sort Select (inside sidebar) */}
                <div className="bg-white md:rounded-2xl md:shadow-sm md:border md:border-gray-200 md:p-5 mb-8 md:hidden">
                  <h3 className="text-lg font-black text-gray-900 mb-3 pb-3 border-b border-gray-100">Trier par</h3>
                  <div className="relative">
                    <select 
                      className="w-full appearance-none border-2 border-gray-100 text-gray-700 text-[15px] rounded-xl p-4 outline-none bg-gray-50 focus:border-blue-500 focus:bg-white transition-all font-semibold"
                      value={sortOption}
                      onChange={(e) => setSortOption(e.target.value)}
                    >
                      <option value="pertinence">Pertinence</option>
                      <option value="prix-asc">Prix croissant ↑</option>
                      <option value="prix-desc">Prix décroissant ↓</option>
                      <option value="nom-az">Nom A-Z</option>
                      <option value="plus-recents">Nouveautés</option>
                      <option value="meilleures-ventes">Meilleures ventes</option>
                    </select>
                    <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none">
                      <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                    </div>
                  </div>
                </div>
              </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1">
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-4 sm:mb-6">
                <div>
                  <h1 className="text-lg sm:text-2xl font-black text-gray-900 leading-tight">
                    {searchQuery ? `Résultats : "${searchQuery}"` : (currentCategory ? currentCategory.nom : 'Tous les produits')}
                  </h1>
                  <p className="text-[10px] sm:text-sm text-gray-500 mt-1">
                    {finalProducts.length} produit{finalProducts.length !== 1 ? 's' : ''}
                  </p>
                </div>
                <div className="mt-4 sm:mt-0 flex items-center gap-3 hidden md:flex">
                  <label className="text-sm text-gray-600 font-medium">Trier par:</label>
                  <select 
                    className="border border-gray-300 text-gray-700 text-sm rounded-lg focus:ring-indigo-500 focus:border-indigo-500 block p-2.5 outline-none"
                    value={sortOption}
                    onChange={(e) => setSortOption(e.target.value)}
                  >
                    <option value="pertinence">Pertinence (Recommandé)</option>
                    <option value="prix-asc">Prix croissant ↑</option>
                    <option value="prix-desc">Prix décroissant ↓</option>
                    <option value="nom-az">Nom A-Z</option>
                    <option value="plus-recents">Nouveautés</option>
                    <option value="meilleures-ventes">Meilleures ventes</option>
                  </select>
                </div>

                {/* Mobile Sort Option inside Sidebar or here? Let's add it in the sidebar too for mobile */}
                {/* I'll add sort to the mobile sidebar content for better UX */}
              </div>

              {/* Product Grid */}
              {currentProducts.length > 0 ? (
                <>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {currentProducts.map(product => (
                      <ProductCard key={product._id} product={product} />
                    ))}
                  </div>
                  
                  {/* Pagination Controls */}
                  {totalPages > 1 && (
                    <div className="flex justify-center items-center mt-10 gap-2 flex-wrap">
                      <button 
                        onClick={() => {
                          setCurrentPage(prev => Math.max(1, prev - 1));
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        disabled={currentPage === 1}
                        className={`px-4 py-2 rounded-lg font-medium transition-colors ${currentPage === 1 ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-200 shadow-sm'}`}
                      >
                        Précédent
                      </button>
                      
                      <div className="flex items-center gap-1 mx-2">
                        {Array.from({ length: totalPages }, (_, i) => i + 1)
                          .filter(pageNum => 
                            pageNum === 1 || 
                            pageNum === totalPages || 
                            (pageNum >= currentPage - 1 && pageNum <= currentPage + 1)
                          )
                          .map((pageNum, index, array) => {
                            const showEllipsis = index > 0 && pageNum - array[index - 1] > 1;
                            return (
                              <React.Fragment key={pageNum}>
                                {showEllipsis && <span className="text-gray-400 px-2">...</span>}
                                <button
                                  onClick={() => {
                                    setCurrentPage(pageNum);
                                    window.scrollTo({ top: 0, behavior: 'smooth' });
                                  }}
                                  className={`w-10 h-10 rounded-lg font-medium transition-all ${currentPage === pageNum ? 'bg-indigo-600 text-white shadow-md' : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-200'}`}
                                >
                                  {pageNum}
                                </button>
                              </React.Fragment>
                            );
                          })
                        }
                      </div>
                      
                      <button 
                        onClick={() => {
                          setCurrentPage(prev => Math.min(totalPages, prev + 1));
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        disabled={currentPage === totalPages}
                        className={`px-4 py-2 rounded-lg font-medium transition-colors ${currentPage === totalPages ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-200 shadow-sm'}`}
                      >
                        Suivant
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
                  <div className="text-5xl mb-4">🔍</div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">Aucun produit trouvé</h3>
                  <p className="text-gray-500">Essayez de modifier vos filtres ou de sélectionner une autre catégorie.</p>
                  {selectedBrands.length > 0 && (
                    <button 
                      onClick={() => setSelectedBrands([])}
                      className="mt-6 px-6 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition-colors"
                    >
                      Effacer les filtres
                    </button>
                  )}
                </div>
              )}
            </main>
          </div>
        </div>
      </div>
      <MarketplaceFooter />
    </div>
  );
};

export default CategoryPage;
