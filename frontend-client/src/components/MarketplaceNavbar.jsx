import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Link, useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import MegaMenu from './MegaMenu';
import CategoryMegaMenu from './CategoryMegaMenu';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { getCategoryTree } from '../services/categorieService';
import { getImageUrl } from '../utils/imageUtils';
import { useChat } from '../contexts/ChatContext';
import '../styles/Marketplace.css';

const MarketplaceNavbar = () => {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user: client, logout } = useAuth();
  const { setIsChatOpen } = useChat();

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const [isMegaMenuOpen, setIsMegaMenuOpen] = useState(false);
  const [hoveredCategory, setHoveredCategory] = useState(null);
  const [categories, setCategories] = useState([]);
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || 'all');
  const { cartCount, cartTotal, setIsCartOpen } = useCart();

  // Suggestions state
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
  const searchRef = useRef(null);

  // Custom Category Dropdown state
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const categoryRef = useRef(null);

  const urlQuery = searchParams.get('q') || '';
  const urlCat = searchParams.get('category') || 'all';

  // Update local state ONLY when URL parameters actually change
  useEffect(() => {
    setSearchQuery(urlQuery);
    setSelectedCategory(urlCat);
  }, [urlQuery, urlCat]);

  useEffect(() => {
    const fetchCats = async () => {
      try {
        const data = await getCategoryTree();
        setCategories(data);
      } catch (err) {
        console.error('Navbar: Failed to fetch categories', err);
      }
    };
    fetchCats();
  }, []);

  // Fetch suggestions with debouncing
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (searchQuery.length >= 2) {
        setIsLoadingSuggestions(true);
        try {
          const res = await axios.get(`${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/produits/suggestions?q=${searchQuery}`);
          setSuggestions(res.data);
          setShowSuggestions(true);
        } catch (err) {
          console.error("Erreur suggestions:", err);
        } finally {
          setIsLoadingSuggestions(false);
        }
      } else {
        setSuggestions([]);
        setShowSuggestions(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
      if (categoryRef.current && !categoryRef.current.contains(event.target)) {
        setIsCategoryOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = () => {
    const queryParams = new URLSearchParams();
    if (searchQuery) queryParams.set('q', searchQuery);
    if (selectedCategory !== 'all') queryParams.set('category', selectedCategory);
    
    navigate(`/search?${queryParams.toString()}`);
  };

  const handleCategoryChange = (catId) => {
    setSelectedCategory(catId);
    setIsCategoryOpen(false);
    
    const queryParams = new URLSearchParams();
    if (searchQuery) queryParams.set('q', searchQuery);
    if (catId !== 'all') queryParams.set('category', catId);
    
    navigate(`/search?${queryParams.toString()}`);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  // Helper to find category name at any level (L1, L2, or L3)
  const findCategoryName = (cats, id) => {
    if (id === 'all') return 'Toutes les catégories';
    for (const cat of cats) {
      if (cat._id === id) return cat.nom;
      if (cat.subcategories) {
        const found = findCategoryName(cat.subcategories, id);
        if (found) return found;
      }
    }
    return null;
  };

  const currentCategoryName = findCategoryName(categories, selectedCategory) || 'Catégorie inconnue';


  const formatPrice = (price) => {
    return parseFloat(price).toFixed(3).replace('.', ',');
  };

  const getDisplayName = () => {
    if (!client) return 'Se Connecter';
    
    // Si c'est un point de vente
    if (client.userType === 'pdv' || client.role === 'pdv') {
      return client.nom || 'Point de Vente';
    }

    // Si c'est un client marketplace (particulier)
    if (client.userType === 'client' || client.role === 'client') {
      if (client.prenom || client.nom) {
        return `${client.prenom || ''} ${client.nom || ''}`.trim();
      }
      return client.email.split('@')[0];
    }

    return client.prenom || client.username || 'Compte';
  };

  return (
    <nav className="marketplace-navbar">
      <div className="top-nav">
        <div className="container nav-content">
          {/* Mobile Menu Button */}
          <button 
            className="mobile-menu-toggle"
            onClick={() => setIsMobileMenuOpen(true)}
            aria-label="Menu"
          >
            <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          {/* Logo */}
          <Link to="/" className="brand-logo" onClick={() => setIsMobileMenuOpen(false)}>
            <span className="brand-text">PLATFORM</span>
            <span className="brand-subtext">.cloud</span>
          </Link>

          {/* Search Bar */}
          <div className="search-container flex-1 max-w-[600px] mx-auto" ref={searchRef}>
            <div className="search-input-wrapper w-full flex items-center bg-slate-100 rounded-full px-4 h-11 border border-slate-200 focus-within:bg-white focus-within:border-blue-500 transition-all shadow-sm">
              <svg className="w-5 h-5 text-slate-400 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input 
                id="marketplace-search-input"
                name="q"
                type="text" 
                placeholder="Rechercher un produit, une marque..." 
                className="flex-1 bg-transparent border-none outline-none text-sm font-bold text-slate-800 placeholder-slate-400 w-full"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                onFocus={() => searchQuery.length >= 2 && setShowSuggestions(true)}
                autoComplete="off"
              />
              
              {/* Suggestions Dropdown */}
              {showSuggestions && (suggestions.length > 0 || isLoadingSuggestions) && (
                <div className="search-suggestions-dropdown absolute top-full left-0 right-0 mt-3 bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden z-[1001] animate-in fade-in slide-in-from-top-2 duration-200">
                  {isLoadingSuggestions ? (
                    <div className="suggestion-loading p-4 text-center text-slate-400 font-bold text-xs uppercase tracking-widest">Chargement...</div>
                  ) : (
                    suggestions.map(item => (
                      <div 
                        key={item._id} 
                        className="suggestion-item flex items-center gap-4 p-3 hover:bg-slate-50 cursor-pointer transition-colors border-b border-slate-50 last:border-0"
                        onClick={() => {
                          setSearchQuery(item.nom);
                          setShowSuggestions(false);
                          navigate(`/product/${item._id}`);
                        }}
                      >
                        <div className="w-12 h-12 bg-white border border-slate-100 rounded-lg flex items-center justify-center p-1 flex-shrink-0">
                          <img src={getImageUrl(item.image)} alt="" className="max-w-full max-h-full object-contain" />
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[13px] font-bold text-slate-800 line-clamp-1">{item.nom}</span>
                          <span className="text-xs font-black text-blue-600">{item.prix_reference.toFixed(3).replace('.', ',')} DT</span>
                        </div>
                      </div>
                    ))
                  )}
                  {suggestions.length > 0 && (
                    <div className="p-3 bg-slate-50 text-center text-[11px] font-black text-slate-500 hover:text-blue-600 cursor-pointer transition-colors uppercase tracking-widest border-t border-slate-100" onClick={handleSearch}>
                      Voir tous les résultats pour "{searchQuery}"
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Nav Actions (Based on screenshot) */}
          <div className="nav-actions-premium">
            <button 
              className="nav-icon-btn" 
              title="Aide"
              onClick={() => setIsChatOpen(true)}
            >
              <span className="icon-circle">?</span>
            </button>
            
            <Link to="/favorites" className="nav-icon-btn relative" title="Mes Favoris">
              <span className="icon-circle text-white">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
                </svg>
              </span>
            </Link>


            {client ? (
              <div className="flex items-center gap-3 md:gap-4">
                <Link to="/profile" className="nav-profile-link relative">
                  <span className="profile-icon-circle">{getDisplayName().charAt(0).toUpperCase()}</span>
                  <span className="profile-text hidden md:block">{getDisplayName()}</span>
                </Link>
                <button onClick={() => setShowLogoutConfirm(true)} className="nav-icon-btn hidden md:block" title="Déconnexion">
                  <span className="icon-circle">⏻</span>
                </button>
              </div>
            ) : (
              <Link to="/login" className="nav-profile-link">
                <span className="profile-icon-circle">U</span>
                <span className="profile-text hidden md:block">Se Connecter</span>
              </Link>
            )}

            <button 
              className="cart-button-premium"
              onClick={() => setIsCartOpen(true)}
            >
              <div className="cart-icon-wrapper">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5 sm:w-6 sm:h-6">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z" />
                </svg>
                {cartCount > 0 && <span className="cart-badge-nav">{cartCount}</span>}
              </div>

              <div className="cart-total-nav">
                <span className="price-bold">{formatPrice(cartTotal)}</span>
                <span className="currency-small">DT</span>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Nav / Category Bar */}
      <div className="bottom-nav">
        <div className="container nav-content relative">
          <div 
            className="mega-menu-trigger-wrapper"
            onMouseEnter={() => setIsMegaMenuOpen(true)}
            onMouseLeave={() => setIsMegaMenuOpen(false)}
          >
            <button className="all-menu-trigger">
              Tous les rayons
            </button>
            <MegaMenu isOpen={isMegaMenuOpen} categories={categories} />
          </div>

          <div className="flex-1 flex items-center h-full overflow-hidden ml-6">
            <ul className="flex items-center gap-6 md:gap-8 h-full text-[12px] md:text-[13px] font-black text-white/90 tracking-widest uppercase">
              <li className={`h-full flex items-center border-b-[3px] transition-all pt-[3px] ${location.pathname === '/' ? 'border-yellow-400 text-white' : 'border-transparent hover:border-white/30 hover:text-white'}`}>
                <Link to="/" className="h-full flex items-center gap-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>
                  ACCUEIL
                </Link>
              </li>
              <li className={`h-full flex items-center border-b-[3px] transition-all pt-[3px] ${location.hash === '#meilleures-offres' ? 'border-yellow-400 text-white' : 'border-transparent hover:border-white/30 hover:text-white'}`}>
                <button 
                  onClick={() => {
                    if (window.location.pathname === '/') {
                      document.getElementById('meilleures-offres')?.scrollIntoView({ behavior: 'smooth' });
                    } else {
                      window.location.href = '/#meilleures-offres';
                    }
                  }}
                  className="outline-none h-full flex items-center"
                >
                  PROMOTIONS
                </button>
              </li>
              <li className={`h-full flex items-center border-b-[3px] transition-all pt-[3px] ${location.hash === '#meilleures-ventes' ? 'border-yellow-400 text-white' : 'border-transparent hover:border-white/30 hover:text-white'}`}>
                <button 
                  onClick={() => {
                    if (window.location.pathname === '/') {
                      document.getElementById('meilleures-ventes')?.scrollIntoView({ behavior: 'smooth' });
                    } else {
                      window.location.href = '/#meilleures-ventes';
                    }
                  }}
                  className="outline-none h-full flex items-center"
                >
                  MEILLEURES VENTES
                </button>
              </li>
              <li className={`h-full flex items-center border-b-[3px] transition-all pt-[3px] ${location.hash === '#nouveautes' ? 'border-yellow-400 text-white' : 'border-transparent hover:border-white/30 hover:text-white'}`}>
                <button 
                  onClick={() => {
                    if (window.location.pathname === '/') {
                      document.getElementById('nouveautes')?.scrollIntoView({ behavior: 'smooth' });
                    } else {
                      window.location.href = '/#nouveautes';
                    }
                  }}
                  className="outline-none h-full flex items-center"
                >
                  NOUVEAUTÉS
                </button>
              </li>
              <li className="h-full flex items-center border-b-[3px] border-transparent hover:border-white/30 hover:text-white transition-all pt-[3px] hidden sm:flex">
                <button onClick={() => setIsChatOpen(true)} className="outline-none h-full flex items-center">
                  AIDE & CONTACT
                </button>
              </li>
              {client && (
                <li className={`h-full flex items-center border-b-[3px] transition-all pt-[3px] ${location.pathname === '/profile' ? 'border-yellow-400 text-white' : 'border-transparent hover:border-white/30 hover:text-white'}`}>
                  <Link to="/profile" className="h-full flex items-center">
                    MON PROFIL
                  </Link>
                </li>
              )}
            </ul>
          </div>
          
          <div className="hidden lg:flex items-center gap-2 text-[12px] font-bold text-white pr-4">
            <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center">
              <svg className="w-3.5 h-3.5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" /></svg>
            </div>
            <span>LIVRAISON EXPRESS</span>
          </div>


        </div>
      </div>

      {/* Mobile Menu Overlay */}
      <div className={`mobile-menu-overlay ${isMobileMenuOpen ? 'open' : ''}`}>
        <div className="mobile-menu-content">
          <div className="mobile-menu-header">
            <Link to="/" className="brand-logo" onClick={() => setIsMobileMenuOpen(false)}>
              <span className="brand-text">PLATFORM</span>
              <span className="brand-subtext">.cloud</span>
            </Link>
            <button className="close-menu" onClick={() => setIsMobileMenuOpen(false)}>×</button>
          </div>
          
          <div className="mobile-menu-body">
            {client && (
              <div className="mobile-user-info">
                <div className="user-avatar">{getDisplayName().charAt(0).toUpperCase()}</div>
                <div className="user-details">
                  <p className="user-name">{getDisplayName()}</p>
                  <p className="user-email">{client.email}</p>
                </div>
              </div>
            )}

            <ul className="mobile-nav-list-clean">
              <li>
                <Link to="/" onClick={() => setIsMobileMenuOpen(false)}>
                  <div className="flex items-center gap-3">
                    <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>
                    <span>Accueil</span>
                  </div>
                  <svg className="w-4 h-4 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                </Link>
              </li>
              <li>
                <Link to="/profile" onClick={() => setIsMobileMenuOpen(false)}>
                  <div className="flex items-center gap-3">
                    <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                    <span>Mon Profil</span>
                  </div>
                  <svg className="w-4 h-4 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                </Link>
              </li>
              <li>
                <Link to="/favorites" onClick={() => setIsMobileMenuOpen(false)}>
                  <div className="flex items-center gap-3">
                    <svg className="w-5 h-5 text-rose-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" /></svg>
                    <span>Mes Favoris</span>
                  </div>
                  <svg className="w-4 h-4 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                </Link>
              </li>
              <li>
                <button onClick={() => { setIsCartOpen(true); setIsMobileMenuOpen(false); }} className="w-full">
                  <div className="flex items-center gap-3">
                    <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
                    <span>Mon Panier</span>
                  </div>
                  <svg className="w-4 h-4 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                </button>
              </li>
              <li>
                <button onClick={() => { setIsChatOpen(true); setIsMobileMenuOpen(false); }} className="w-full">
                  <div className="flex items-center gap-3">
                    <svg className="w-5 h-5 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
                    <span>Support Client</span>
                  </div>
                  <svg className="w-4 h-4 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                </button>
              </li>
            </ul>

            <div className="mobile-categories-section">
              <h4 className="categories-header-title">Toutes les catégories</h4>
              <ul className="mobile-cat-list-clean">
                {categories.map(cat => (
                  <li key={cat._id}>
                    <Link to={`/search?category=${cat._id}`} onClick={() => setIsMobileMenuOpen(false)}>
                      <span className="cat-name-text">{cat.nom}</span>
                      <svg className="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" /></svg>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {client ? (
              <button onClick={() => { setShowLogoutConfirm(true); setIsMobileMenuOpen(false); }} className="mobile-logout-btn">
                Déconnexion
              </button>
            ) : (
              <Link to="/login" className="mobile-login-btn" onClick={() => setIsMobileMenuOpen(false)}>
                Se Connecter
              </Link>
            )}
          </div>
        </div>
        <div className="mobile-menu-backdrop" onClick={() => setIsMobileMenuOpen(false)}></div>
      </div>

      {/* Custom Logout Confirmation Modal */}
      {showLogoutConfirm && (
        <div className="logout-modal-overlay">
          <div className="logout-modal-container">
            <div className="logout-modal-icon">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-8 h-8 text-rose-500">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5.636 5.636a9 9 0 1 0 12.728 0M12 3v9" />
              </svg>
            </div>
            <h3 className="logout-modal-title">Déconnexion</h3>
            <p className="logout-modal-message">Êtes-vous sûr de vouloir vous déconnecter de votre compte ?</p>
            <div className="logout-modal-actions">
              <button className="logout-modal-btn cancel" onClick={() => setShowLogoutConfirm(false)}>
                Annuler
              </button>
              <button className="logout-modal-btn confirm" onClick={() => {
                logout();
                setShowLogoutConfirm(false);
              }}>
                Se déconnecter
              </button>
            </div>
          </div>
        </div>
      )}

      <style dangerouslySetInnerHTML={{ __html: `
        .marketplace-navbar {
          background-color: var(--mk-primary);
          color: white;
          width: 100%;
          position: sticky;
          top: 0;
          z-index: 1000;
        }

        .nav-content {
          display: flex;
          align-items: center;
          height: 70px;
          gap: 1.5rem;
        }

        .brand-logo { text-decoration: none; color: white; display: flex; flex-direction: column; }
        .brand-text { font-weight: 900; font-size: 1.5rem; line-height: 1; }
        .brand-subtext { color: var(--mk-accent); font-size: 0.8rem; font-weight: 700; letter-spacing: 1px; }

        .search-container {
          flex: 1;
          display: flex;
          background: white;
          border-radius: 999px; /* Pill shape for premium look */
          height: 48px;
          position: relative;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
          border: 2px solid transparent;
          transition: all 0.3s ease;
        }

        .search-container:focus-within {
          border-color: var(--mk-accent);
          box-shadow: 0 0 0 4px rgba(250, 204, 21, 0.2);
        }

        .search-input-wrapper {
          flex: 1;
          position: relative;
          display: flex;
          align-items: center;
        }

        .search-input-icon {
          width: 20px;
          height: 20px;
          color: #94a3b8;
          position: absolute;
          left: 16px;
          pointer-events: none;
        }

        .search-container input { 
          flex: 1; 
          border: none; 
          padding: 0 16px 0 48px; 
          outline: none; 
          font-size: 0.95rem; 
          font-weight: 500;
          color: #0f172a; 
          background: transparent;
          width: 100%;
        }

        .search-container input::placeholder {
          color: #94a3b8;
          font-weight: 500;
        }

        .search-suggestions-dropdown {
          position: absolute;
          top: calc(100% + 12px);
          left: 0;
          right: 0;
          background: white;
          border-radius: 16px;
          box-shadow: 0 20px 40px -10px rgba(0, 0, 0, 0.15), 0 10px 20px -10px rgba(0, 0, 0, 0.1);
          border: 1px solid #f1f5f9;
          overflow: hidden;
          z-index: 2000;
          animation: slideIn 0.2s ease-out;
        }

        @keyframes slideIn {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .suggestion-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 10px 15px;
          cursor: pointer;
          transition: background 0.2s;
        }

        .suggestion-item:hover {
          background: #f8fafc;
        }

        .suggestion-img {
          width: 40px;
          height: 40px;
          background: #f8fafc;
          border-radius: 8px;
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 1px solid #f1f5f9;
        }

        .suggestion-img img {
          max-width: 100%;
          max-height: 100%;
          object-fit: contain;
        }

        .suggestion-info {
          display: flex;
          flex-direction: column;
        }

        .suggestion-name {
          font-size: 0.85rem;
          font-weight: 700;
          color: #1e293b;
          line-height: 1.2;
        }

        .suggestion-price {
          font-size: 0.75rem;
          font-weight: 800;
          color: #2563eb;
        }

        .suggestion-loading {
          padding: 15px;
          text-align: center;
          font-size: 0.8rem;
          font-weight: 700;
          color: #94a3b8;
        }

        .suggestion-footer {
          padding: 10px 15px;
          background: #f1f5f9;
          font-size: 0.75rem;
          font-weight: 800;
          color: #475569;
          text-align: center;
          cursor: pointer;
        }

        .suggestion-footer:hover {
          background: #e2e8f0;
          color: #1e293b;
        }
        .category-select {
          background: #f8fafc;
          border: none;
          padding: 0 15px;
          border-right: 1px solid #e2e8f0;
          cursor: pointer;
          font-size: 0.8rem;
          font-weight: 700;
          color: #475569;
          max-width: 180px;
        }

        .search-btn {
          background: var(--mk-accent);
          border: none;
          padding: 0 28px;
          font-size: 1rem;
          font-weight: 800;
          color: #1e3a8a;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .search-btn:hover { 
          background: #eab308; /* Slightly darker */
          color: #0f172a;
        }

        /* NAV ACTIONS PREMIUM (Based on screenshot) */
        .nav-actions-premium {
          display: flex;
          align-items: center;
          gap: 1.5rem;
        }

        .nav-icon-btn {
          background: none;
          border: none;
          color: white;
          cursor: pointer;
          padding: 5px;
        }

        .icon-circle {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 32px;
          height: 32px;
          border: 2px solid white;
          border-radius: 50%;
          font-weight: 900;
          font-size: 1.1rem;
        }

        .badge-blue {
          position: absolute;
          top: -5px;
          right: -5px;
          background: #2563eb;
          color: white;
          font-size: 0.7rem;
          font-weight: 900;
          min-width: 18px;
          height: 18px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 2px solid white;
        }

        .nav-profile-link {
          display: flex;
          align-items: center;
          gap: 10px;
          text-decoration: none;
          color: white;
        }

        .profile-icon-circle {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 32px;
          height: 32px;
          border: 2px solid white;
          border-radius: 50%;
          font-weight: 900;
        }

        .profile-text {
          font-weight: 700;
          font-size: 0.95rem;
        }

        .cart-button-premium {
          display: flex;
          align-items: center;
          gap: 12px;
          background: white;
          border: 1px solid #2563eb;
          padding: 6px 15px;
          border-radius: 30px;
          cursor: pointer;
          transition: 0.3s;
          color: #2563eb;
        }

        .cart-button-premium:hover {
          background: #eff6ff;
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(37, 99, 235, 0.15);
        }

        .cart-icon-wrapper {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .cart-badge-nav {
          position: absolute;
          top: -8px;
          right: -8px;
          background: #2563eb;
          color: white;
          font-size: 0.75rem;
          font-weight: 900;
          min-width: 20px;
          height: 20px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 2px solid white;
        }

        .cart-total-nav {
          display: flex;
          align-items: flex-start;
          line-height: 1;
        }

        .price-bold {
          font-size: 1.4rem;
          font-weight: 900;
          letter-spacing: -0.5px;
        }

        .currency-small {
          font-size: 0.7rem;
          font-weight: 800;
          margin-top: 2px;
          margin-left: 2px;
        }

        .bottom-nav {
          background-color: var(--mk-secondary);
          height: 44px;
        }

        .bottom-nav .nav-content {
          height: 100%;
          gap: 0.5rem;
        }

        .mega-menu-trigger-wrapper {
          height: 100%;
          display: flex;
          align-items: center;
        }

        .all-menu-trigger {
          background: transparent;
          border: none;
          color: white;
          font-weight: 800;
          font-size: 0.95rem;
          cursor: pointer;
          height: 100%;
          padding: 0 15px;
          display: flex;
          align-items: center;
          gap: 8px;
          border-radius: 4px;
          transition: background-color 0.2s;
        }

        .all-menu-trigger::before {
          content: '☰';
          font-size: 1.2rem;
          font-weight: normal;
        }

        .all-menu-trigger:hover {
          background-color: rgba(255, 255, 255, 0.15);
        }

        .quick-links { 
          display: flex; 
          align-items: center;
          list-style: none; 
          padding: 0; 
          margin: 0; 
          gap: 4px; 
          height: 100%; 
        }
        
        .quick-links li { 
          height: 100%; 
          display: flex; 
          align-items: center; 
        }
        
        .quick-links a { 
          color: white; 
          text-decoration: none; 
          font-size: 0.95rem; 
          font-weight: 600; 
          padding: 0 12px; 
          height: 100%; 
          display: flex; 
          align-items: center;
          border-radius: 4px;
          transition: background-color 0.2s;
        }
        
        .quick-links a:hover { 
          background-color: rgba(255, 255, 255, 0.15); 
          text-decoration: none; 
        }

        .horizontal-categories {
          display: flex;
          align-items: center;
          gap: 4px;
          list-style: none;
          padding: 0;
          margin: 0;
          height: 100%;
          overflow-x: auto;
          scrollbar-width: none;
        }

        .horizontal-categories::-webkit-scrollbar { display: none; }

        .category-item {
          height: 100%;
          display: flex;
          align-items: center;
          position: static; /* Important for full-width mega menu */
        }

        .category-link {
          color: white;
          text-decoration: none;
          font-size: 13px;
          font-weight: 700;
          padding: 0 16px;
          height: 100%;
          display: flex;
          align-items: center;
          white-space: nowrap;
          border-radius: 4px;
          transition: all 0.2s;
        }

        .category-link:hover {
          background-color: rgba(255, 255, 255, 0.15);
        }

        .promo-link {
          color: #fbbf24 !important;
          font-weight: 800 !important;
        }

        /* Hide Number Spinners */
        input::-webkit-outer-spin-button,
        input::-webkit-inner-spin-button {
          -webkit-appearance: none;
          margin: 0;
        }
        input[type=number] {
          -moz-appearance: textfield;
        }

        /* RESPONSIVE STYLES */
        .mobile-menu-toggle { display: none; background: none; border: none; color: white; cursor: pointer; padding: 5px; }
        
        .mobile-menu-overlay {
          position: fixed;
          top: 0; left: 0; right: 0; bottom: 0;
          z-index: 9999;
          visibility: hidden;
          pointer-events: none;
        }
        .mobile-menu-overlay.open { visibility: visible; pointer-events: auto; }

        .mobile-menu-content {
          position: absolute;
          top: 0; left: 0; bottom: 0;
          width: min(85vw, 320px);
          background: white;
          z-index: 10001;
          transform: translateX(-100%);
          transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          display: flex;
          flex-direction: column;
          box-shadow: 20px 0 50px rgba(0,0,0,0.15);
        }
        .mobile-menu-overlay.open .mobile-menu-content { transform: translateX(0); }

        .mobile-menu-backdrop {
          position: absolute;
          top: 0; left: 0; right: 0; bottom: 0;
          background: rgba(0,0,0,0.5);
          backdrop-filter: blur(4px);
          z-index: 10000;
          opacity: 0;
          transition: opacity 0.3s ease;
        }
        .mobile-menu-overlay.open .mobile-menu-backdrop { opacity: 1; }

        .mobile-menu-header {
          padding: 20px;
          border-bottom: 1px solid #f1f5f9;
          display: flex;
          align-items: center;
          justify-content: space-between;
          background: var(--mk-primary);
        }
        .close-menu { font-size: 32px; color: white; background: none; border: none; cursor: pointer; line-height: 1; }

        .mobile-menu-body { flex: 1; overflow-y: auto; padding: 20px; }
        
        .mobile-user-info {
          display: flex;
          align-items: center;
          gap: 12px;
          padding-bottom: 20px;
          margin-bottom: 20px;
          border-bottom: 1px solid #f1f5f9;
        }
        .user-avatar {
          width: 48px; height: 48px;
          background: var(--mk-primary);
          color: white;
          border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          font-weight: 900; font-size: 1.2rem;
        }
        .user-name { font-weight: 800; color: #1e293b; font-size: 0.9rem; }
        .user-email { font-size: 0.75rem; color: #64748b; font-weight: 600; }

        .mobile-nav-list-clean { list-style: none; padding: 0; margin: 0; }
        .mobile-nav-list-clean li { 
          border-bottom: 1px solid #f1f5f9;
        }
        .mobile-nav-list-clean li:last-child {
          border-bottom: none;
        }
        .mobile-nav-list-clean a, .mobile-nav-list-clean button {
          display: flex; 
          align-items: center;
          justify-content: space-between;
          width: 100%; 
          text-align: left;
          padding: 16px 8px;
          color: #334155;
          text-decoration: none;
          font-weight: 600;
          font-size: 0.95rem;
          border: none;
          background: transparent;
          transition: background-color 0.2s;
        }
        .mobile-nav-list-clean a:active, .mobile-nav-list-clean button:active { 
          background: #f8fafc;
        }

        .mobile-categories-section { margin-top: 30px; padding-bottom: 20px; }
        
        .categories-header-title {
          font-size: 1.15rem;
          color: #111;
          font-weight: 800;
          margin-bottom: 16px;
          padding-left: 5px;
        }

        .mobile-cat-list-clean { list-style: none; padding: 0; margin: 0; }
        .mobile-cat-list-clean li {
          margin-bottom: 2px;
        }
        .mobile-cat-list-clean a {
          display: flex;
          align-items: center;
          justify-content: space-between;
          width: 100%;
          padding: 14px 5px;
          color: #1f2937;
          text-decoration: none;
          background: transparent;
          transition: background-color 0.2s;
        }
        .mobile-cat-list-clean a:active {
          background: #f8fafc;
        }
        .cat-name-text {
          font-size: 1.05rem;
          font-weight: 400;
        }

        .mobile-login-btn, .mobile-logout-btn {
          display: block; width: 100%; text-align: center;
          margin-top: 30px;
          padding: 16px;
          border-radius: 16px;
          font-weight: 900;
          text-decoration: none;
          font-size: 0.9rem;
          border: none;
        }
        .mobile-login-btn { background: var(--mk-primary); color: white; }
        .mobile-logout-btn { background: #fee2e2; color: #ef4444; }

        @media (max-width: 1024px) {
          .search-container { max-width: none; }
          .category-select, .appearance-none { display: none !important; }
        }

        @media (max-width: 768px) {
          .nav-content {
            height: auto;
            flex-wrap: wrap;
            padding: 10px 1rem;
            gap: 10px;
          }
          .nav-content .mobile-menu-toggle { display: block; order: 1; padding: 8px; margin-left: -8px; }
          .nav-content .brand-logo { order: 2; margin-right: auto; transform: scale(0.9); transform-origin: left center; }
          .nav-content .nav-actions-premium { order: 3; gap: 0.5rem; }
          
          /* Simplification : the search container now uses standard flex and padding */
          .search-container { 
            order: 4; 
            width: 100%; 
            flex: none; 
            margin-top: 5px;
          }
          
          .price-bold { font-size: 1rem; }
          
          .bottom-nav { display: none; }
          
          .price-bold { font-size: 1rem; }
          .cart-button-premium { padding: 4px 10px; border-radius: 20px; }
          .nav-icon-btn { display: none; }
          .nav-icon-btn.relative { display: flex; align-items: center; justify-content: center; width: 40px; height: 40px; } 
        }

        @media (max-width: 480px) {
          .brand-text { font-size: 1.1rem; }
          .brand-subtext { font-size: 0.6rem; }
          .cart-total-nav { display: none; }
          .cart-button-premium { border: none; background: transparent; padding: 0; box-shadow: none; }
          
          /* Modern Cart Icon for Mobile */
          .cart-icon-wrapper { 
            background: rgba(255,255,255,0.15); 
            width: 44px; height: 44px; 
            display: flex; align-items: center; justify-content: center; 
            border-radius: 50%;
            border: none;
            color: white;
            box-shadow: 0 4px 10px rgba(0,0,0,0.05);
            transition: all 0.2s;
          }
          .cart-icon-wrapper:active {
            transform: scale(0.95);
            background: rgba(255,255,255,0.25);
          }
          .cart-badge-nav {
            top: -2px;
            right: -2px;
            background: #ef4444; /* Bright red for visibility */
            border-color: #ef4444;
            font-size: 0.7rem;
            min-width: 18px;
            height: 18px;
            box-shadow: 0 2px 4px rgba(239, 68, 68, 0.3);
          }
          
          .icon-circle { width: 42px; height: 42px; border-radius: 12px; }
          .nav-actions-premium { gap: 0.35rem; }
        }

        /* Logout confirmation modal styling */
        .logout-modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(15, 23, 42, 0.6);
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 9999;
          animation: modalFadeIn 0.25s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .logout-modal-container {
          background: #ffffff;
          border-radius: 24px;
          padding: 2.25rem 2rem;
          width: 90%;
          max-width: 420px;
          box-shadow: 0 25px 50px -12px rgba(15, 23, 42, 0.25);
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          border: 1px solid rgba(241, 245, 249, 0.8);
          animation: modalSlideUp 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
        }

        .logout-modal-icon {
          width: 64px;
          height: 64px;
          background: #fff1f2;
          border-radius: 20px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 1.5rem;
          color: #f43f5e;
        }

        .logout-modal-title {
          color: #0f172a;
          font-size: 1.25rem;
          font-weight: 800;
          margin: 0 0 0.5rem 0;
          font-family: inherit;
        }

        .logout-modal-message {
          color: #64748b;
          font-size: 0.95rem;
          line-height: 1.5;
          margin: 0 0 2rem 0;
          font-weight: 500;
        }

        .logout-modal-actions {
          display: flex;
          gap: 0.75rem;
          width: 100%;
        }

        .logout-modal-btn {
          flex: 1;
          padding: 0.85rem 1rem;
          border-radius: 14px;
          font-weight: 700;
          font-size: 0.95rem;
          cursor: pointer;
          transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
          border: none;
          outline: none;
        }

        .logout-modal-btn.cancel {
          background: #f1f5f9;
          color: #475569;
        }

        .logout-modal-btn.cancel:hover {
          background: #e2e8f0;
          color: #1e293b;
        }

        .logout-modal-btn.confirm {
          background: #ef4444;
          color: #ffffff;
        }

        .logout-modal-btn.confirm:hover {
          background: #dc2626;
          box-shadow: 0 8px 20px -6px rgba(239, 68, 68, 0.5);
        }

        @keyframes modalFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes modalSlideUp {
          from { opacity: 0; transform: translateY(24px) scale(0.96); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}} />
    </nav>
  );
};

export default MarketplaceNavbar;

