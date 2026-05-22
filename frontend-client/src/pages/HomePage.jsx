import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import ProductCardSkeleton from '../components/skeletons/ProductCardSkeleton';
import MarketplaceNavbar from '../components/MarketplaceNavbar';
import MarketplaceFooter from '../components/MarketplaceFooter';
import { getAllProducts, getTopSellers } from '../services/productService';
import { getCategoryTree } from '../services/categorieService';
import slideService from '../services/slideService';
import { getImageUrl } from '../utils/imageUtils';
import '../styles/Marketplace.css';

const ProductRow = ({ title, subtitle, products, linkUrl }) => {
  const scrollRef = useRef(null);

  const scroll = (direction) => {
    if (scrollRef.current) {
      const { scrollLeft, clientWidth } = scrollRef.current;
      const scrollTo = direction === 'left' ? scrollLeft - (clientWidth * 0.8) : scrollLeft + (clientWidth * 0.8);
      scrollRef.current.scrollTo({ left: scrollTo, behavior: 'smooth' });
    }
  };

  return (
    <section className="products-section container">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 pb-3 border-b-2 border-slate-100">
        <div className="mb-4 sm:mb-0">
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">{title}</h2>
          {subtitle && <p className="text-sm font-bold text-slate-500 mt-2">{subtitle}</p>}
        </div>
        {linkUrl && (
          <Link 
            to={linkUrl} 
            className="group flex items-center justify-center gap-2 text-[13px] font-bold text-blue-600 bg-blue-50 hover:bg-blue-600 hover:text-white px-5 py-2.5 rounded-full transition-all duration-300 w-fit"
          >
            Voir tout
            <svg className="w-4 h-4 transition-transform group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </Link>
        )}
      </div>

      <div className="row-relative-container">
        {products.length > 0 ? (
          <>
            <button className="row-arrow prev" onClick={() => scroll('left')}>
              <span>‹</span>
            </button>

            <div ref={scrollRef} className="product-row-scroll no-scrollbar">
              {products.map(p => (
                <div key={p._id} className="row-item">
                  <ProductCard product={p} />
                </div>
              ))}
            </div>

            <button className="row-arrow next" onClick={() => scroll('right')}>
              <span>›</span>
            </button>
          </>
        ) : (
          <div className="text-center text-gray-500 py-8">Bientôt disponible.</div>
        )}
      </div>
    </section>
  );
};

const HomePage = () => {
  const [newArrivals, setNewArrivals] = useState([]);
  const [topSellers, setTopSellers] = useState([]);
  const [essentials, setEssentials] = useState([]);
  const [promotions, setPromotions] = useState([]);
  const [snacks, setSnacks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  // Hero Slider State
  const [currentSlide, setCurrentSlide] = useState(0);
  const [slides, setSlides] = useState([]);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [slides.length]);

  useEffect(() => {
    const fetchHomepageData = async () => {
      setLoading(true);
      try {
        const [allProds, catTree, activeSlides] = await Promise.all([
          getAllProducts(),
          getCategoryTree(),
          slideService.getActiveSlides()
        ]);
        
        setSlides(activeSlides);

        // Calculate product counts for each root category (including all nested subcategories)
        const sortedCategories = [...catTree].sort((catA, catB) => {
          const countProducts = (category) => {
            let categoryIds = new Set();
            const extractIds = (cat) => {
              if (!cat) return;
              if (cat._id) categoryIds.add(cat._id.toString());
              if (cat.subcategories && Array.isArray(cat.subcategories)) {
                cat.subcategories.forEach(extractIds);
              }
            };
            extractIds(category);
            
            return allProds.filter(p => p.categorie && (
              (p.categorie._id && categoryIds.has(p.categorie._id.toString())) ||
              (typeof p.categorie === 'string' && categoryIds.has(p.categorie))
            )).length;
          };

          const countA = countProducts(catA);
          const countB = countProducts(catB);
          return countB - countA; // Descending order
        });

        // Take top 16 categories with the most products
        setCategories(sortedCategories.slice(0, 16));

        let topProds = [];
        try {
          topProds = await getTopSellers();
        } catch (err) {
          console.warn("Fallback aux produits récents pour top sellers");
          topProds = [...allProds].slice(0, 8);
        }

        // Helper: push out-of-stock to the end within any list
        const sortInStockFirst = (arr) =>
          [...arr].sort((a, b) => {
            const aOut = a.stockDisponible === 0 ? 1 : 0;
            const bOut = b.stockDisponible === 0 ? 1 : 0;
            return aOut - bOut;
          });

        // 1. New Arrivals: Only products from last 30 days, fallback to 60 days
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        const sixtyDaysAgo = new Date();
        sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);

        let filteredNewProds = [...allProds].filter(p => new Date(p.createdAt) >= thirtyDaysAgo);
        if (filteredNewProds.length < 4) {
          filteredNewProds = [...allProds].filter(p => new Date(p.createdAt) >= sixtyDaysAgo);
        }
        
        const finalNewProds = sortInStockFirst(
          filteredNewProds
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
            .slice(0, 8)
        );

        const isMatchingKeywords = (p, keywords) => {
          const prodName = (p.nom || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
          const catName = (p.categorie?.nom || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
          
          return keywords.some(kw => {
            const normalizedKw = kw.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
            return prodName.includes(normalizedKw) || catName.includes(normalizedKw);
          });
        };

        // 2. Essentials: Check names AND categories
        let essProds = allProds.filter(p => isMatchingKeywords(p, [
          'lait', 'eau', 'frais', 'pain', 'boulangerie', 'yaourt', 'fromage', 
          'fruit', 'legume', 'oeuf', 'beurre', 'farine', 'huile', 'sucre', 'riz', 'pate', 'pdp', 'jus', 'boisson'
        ]));

        // 3. Snacks: Check names AND categories
        let snackProds = allProds.filter(p => isMatchingKeywords(p, [
          'biscuit', 'chocolat', 'snack', 'bonbon', 'chips', 'confiserie', 'gaufrette'
        ]));

        const now = new Date();
        // Reset hours for a more stable comparison
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

        const promoProds = allProds.filter(p => {
          const promo = p.promotionActive;
          if (!promo || !promo.actif) return false;
          
          const start = new Date(promo.dateDebut);
          const end = new Date(promo.dateFin);
          
          // normalize dates for comparison (inclusive of the whole start and end days)
          const startDate = new Date(start.getFullYear(), start.getMonth(), start.getDate());
          const endDate = new Date(end.getFullYear(), end.getMonth(), end.getDate(), 23, 59, 59, 999);
          
          return now >= startDate && now <= endDate;
        });

        const sortedPromos = [...promoProds].sort((a, b) => {
          // 1. Stock (in stock first)
          const aOut = a.stockDisponible === 0 ? 1 : 0;
          const bOut = b.stockDisponible === 0 ? 1 : 0;
          if (aOut !== bOut) return aOut - bOut;
          
          // 2. Newest first (promotion or product)
          return new Date(b.createdAt) - new Date(a.createdAt);
        });

        setNewArrivals(finalNewProds);
        setTopSellers(sortInStockFirst(topProds && topProds.length > 0 ? topProds : (finalNewProds.length > 0 ? finalNewProds : [])));
        setEssentials(sortInStockFirst(essProds.slice(0, 12))); // Increased limit for essentials
        setPromotions(sortedPromos.slice(0, 16)); // Increased limit for better visibility
        setSnacks(sortInStockFirst(snackProds.slice(0, 12)));

      } catch (err) {
        console.error("Erreur chargement page d'accueil:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchHomepageData();
  }, []);

  // Handle scrolling to hash fragments (like #meilleures-offres)
  useEffect(() => {
    if (window.location.hash) {
      const id = window.location.hash.substring(1);
      const element = document.getElementById(id);
      if (element) {
        setTimeout(() => {
          element.scrollIntoView({ behavior: 'smooth' });
        }, 500); // Small delay to ensure content is rendered
      }
    }
  }, [loading]);

  return (
    <div className="marketplace-body bg-gray-50 flex flex-col min-h-screen">
      <MarketplaceNavbar />

      <div className="flex-grow">
        {/* 1. HERO SLIDER (RESTORED TO ORIGINAL BEHAVIOR) */}
      <section className="hero-slider-section">
        <div 
          className="hero-slider-track" 
          style={{ transform: `translateX(-${currentSlide * 100}%)` }}
        >
          {slides.length > 0 ? (
            slides.map((slide, index) => (
              <div 
                key={slide._id} 
                className="hero-slide"
                style={{ 
                  backgroundImage: `url(${getImageUrl(slide.image)})`,
                  backgroundSize: 'cover',
                  backgroundPosition: `center ${slide.imagePosition || 50}%`
                }}
              >
                <div className="hero-slide-overlay"></div>
                <div className="container hero-content-centered">
                  <div className="hero-text-box-centered">
                    {slide.badge && <span className="hero-badge">{slide.badge}</span>}
                    <h1>{slide.titre}</h1>
                    <p>{slide.sousTitre}</p>
                    <Link to={slide.lienBouton || "/search"} className="premium-button">
                      {slide.texteBouton || "Découvrir l'offre"}
                    </Link>
                  </div>
                </div>
              </div>
            ))
          ) : loading ? (
            /* Skeleton while loading to avoid flash */
            <div className="hero-slide hero-slide-skeleton">
              <div className="skeleton-pulse"></div>
            </div>
          ) : (
            /* Fallback slide only if truly no slides found */
            <div className="hero-slide hero-slide-fallback">
              <div className="container hero-content-centered">
                <div className="hero-text-box-centered">
                  <span className="hero-badge">Nouveau</span>
                  <h1>Bienvenue sur notre Marketplace</h1>
                  <p>Découvrez nos produits frais et nos meilleures offres quotidiennes.</p>
                  <Link to="/search" className="premium-button">Explorer le catalogue</Link>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="slider-dots">
            {slides.map((_, i) => (
              <button
                key={i}
                className={`dot ${currentSlide === i ? 'active' : ''}`}
                onClick={() => setCurrentSlide(i)}
              />
            ))}
          </div>
        </section>

        {loading ? (
          <div className="container py-12">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {[...Array(8)].map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          </div>
        ) : (
          <>
            <div id="meilleures-ventes">
              <ProductRow
                title="Meilleures Ventes"
                subtitle="Les produits les plus populaires chez nos clients"
                products={topSellers}
                linkUrl="/search"
              />
            </div>

            {essentials.length > 0 && (
              <ProductRow
                title="Les Essentiels du Quotidien"
                subtitle="Lait, Eau, Pain, Frais... Tout ce dont vous avez besoin."
                products={essentials}
                linkUrl="/search"
              />
            )}

            {snacks.length > 0 && (
              <ProductRow 
                title="Pour une petite faim" 
                subtitle="Craquez pour nos biscuits, chocolats et encas"
                products={snacks} 
                linkUrl="/search" 
              />
            )}

            {promotions.length > 0 && (
              <div id="meilleures-offres">
                <ProductRow 
                  title="Nos Meilleures Offres" 
                  subtitle="-20%, Lots familiaux, Prix choc"
                  products={promotions} 
                  linkUrl="/search" 
                />
              </div>
            )}


            {newArrivals.length > 0 && (
              <div id="nouveautes">
                <ProductRow
                  title="Nouveautés"
                  subtitle="Découvrez les derniers produits arrivés en rayon"
                  products={newArrivals}
                  linkUrl="/search?sort=newest"
                />
              </div>
            )}

          {/* 5. CATEGORIES - Premium Circular Design */}
          <section className="categories-preview container mt-16 mb-20">
            <div className="section-header-modern flex items-center justify-between mb-10">
              <div>
                <h2 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight">Explorer nos rayons</h2>
                <p className="text-gray-500 font-medium mt-1">Le meilleur de chaque univers à portée de clic</p>
              </div>
              <Link to="/search" className="hidden sm:flex items-center gap-2 text-indigo-600 font-bold hover:gap-3 transition-all duration-300">
                Tout voir <span className="text-xl">→</span>
              </Link>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-x-4 gap-y-10">
              {categories.map((cat, i) => {
                // Système intelligent d'attribution d'émojis
                const getCategoryEmoji = (categoryName) => {
                  if (!categoryName) return "📦";
                  
                  // Normalisation : mise en minuscules et suppression des accents
                  const name = categoryName.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

                  const emojiMap = {
                    // Boissons
                    'boisson': '🥤', 'eau': '💧', 'jus': '🧃', 'soda': '🥤', 'cafe': '☕', 'the': '🍵', 'biere': '🍺', 'vin': '🍷', 'alcool': '🍾',
                    // Frais & Laitier
                    'lait': '🥛', 'fromage': '🧀', 'beurre': '🧈', 'yaourt': '🥄', 'creme': '🥛', 'oeuf': '🥚', 'frais': '❄️', 'cremerie': '🧀',
                    // Viande & Poisson
                    'viande': '🥩', 'poulet': '🍗', 'volaill': '🍗', 'poisson': '🐟', 'sardin': '🐟', 'thon': '🥫', 'saumon': '🍣', 'charcuteri': '🥓',
                    // Fruits & Légumes
                    'fruit': '🍎', 'legum': '🥦', 'pomme': '🍎', 'banane': '🍌', 'tomate': '🍅', 'salade': '🥬', 'carotte': '🥕', 'pomme de terre': '🥔', 'oignon': '🧅',
                    // Epicerie Sucrée
                    'sucr': '🍬', 'chocolat': '🍫', 'biscuit': '🍪', 'cookie': '🍪', 'gateau': '🍰', 'bonbon': '🍬', 'miel': '🍯', 'confitur': '🍓', 'cereal': '🥣', 'dessert': '🍮', 'snack': '🍿',
                    // Epicerie Salée
                    'sale': '🥨', 'pat': '🍝', 'riz': '🍚', 'huile': '🍾', 'epice': '🌶️', 'sel': '🧂', 'poivre': '🧂', 'conserve': '🥫', 'sauce': '🍅', 'canette': '🥫',
                    // Boulangerie
                    'pain': '🥖', 'boulangeri': '🥐', 'viennoiseri': '🥐',
                    // Maison & Entretien
                    'entretien': '🧽', 'nettoy': '🧹', 'lessiv': '🫧', 'vaissel': '🍽️', 'hygien': '🧼', 'beaute': '💄', 'shampoing': '🧴', 'savon': '🧼', 'papier': '🧻',
                    // Animaux
                    'anim': '🐾', 'chat': '🐈', 'chien': '🐕', 'croquett': '🦴',
                    // Bébé
                    'bebe': '🍼', 'couche': '👶'
                  };

                  // Recherche par mot-clé
                  for (const [keyword, emoji] of Object.entries(emojiMap)) {
                    if (name.includes(keyword)) {
                      return emoji;
                    }
                  }

                  // Fallback intelligent : génère toujours le même émoji pour un même nom (hachage déterministe)
                  const fallbacks = ['🛍️', '🛒', '✨', '🎁', '💎', '🌟', '🌈', '🔥', '🏆', '🎯'];
                  let hash = 0;
                  for (let i = 0; i < name.length; i++) {
                    hash = name.charCodeAt(i) + ((hash << 5) - hash);
                  }
                  const index = Math.abs(hash) % fallbacks.length;
                  return fallbacks[index];
                };

                const categoryColors = [
                  "bg-rose-50 text-rose-600 border-rose-100",
                  "bg-blue-50 text-blue-600 border-blue-100",
                  "bg-emerald-50 text-emerald-600 border-emerald-100",
                  "bg-amber-50 text-amber-600 border-amber-100",
                  "bg-purple-50 text-purple-600 border-purple-100",
                  "bg-cyan-50 text-cyan-600 border-cyan-100",
                  "bg-orange-50 text-orange-600 border-orange-100",
                  "bg-indigo-50 text-indigo-600 border-indigo-100"
                ];

                const colorClass = categoryColors[i % categoryColors.length];
                const icon = getCategoryEmoji(cat.nom);
                
                return (
                  <Link 
                    to={`/search?category=${cat._id}`} 
                    key={cat._id} 
                    className="flex flex-col items-center gap-3 group cursor-pointer h-full"
                  >
                    <div className={`relative w-20 h-20 sm:w-24 sm:h-24 rounded-full ${colorClass} border-2 flex items-center justify-center text-3xl sm:text-4xl shadow-sm transition-all duration-500 group-hover:shadow-xl group-hover:-translate-y-2 group-hover:scale-105`}>
                      {/* Subtle Glow Effect on Hover */}
                      <div className="absolute inset-0 rounded-full bg-current opacity-0 group-hover:opacity-10 blur-xl transition-opacity duration-500"></div>
                      <span className="relative z-10 transition-transform duration-500 group-hover:scale-110">{icon}</span>
                    </div>
                    <div className="flex flex-col items-center gap-1 w-full px-1">
                      <span className="text-[11px] sm:text-[13px] font-black text-gray-800 text-center leading-tight transition-colors group-hover:text-indigo-600 line-clamp-2 h-[2.5rem] flex items-center justify-center overflow-hidden w-full">
                        {cat.nom}
                      </span>
                      <div className="w-0 h-1 bg-indigo-500 rounded-full group-hover:w-8 transition-all duration-300"></div>
                    </div>
                  </Link>
                );
              })}
            </div>

            {/* Mobile View All */}
            <div className="sm:hidden mt-10 text-center">
              <Link to="/search" className="inline-flex items-center gap-2 px-6 py-3 bg-white border border-gray-200 rounded-full text-gray-700 font-bold shadow-sm active:scale-95 transition-all">
                Voir tout le catalogue <span>→</span>
              </Link>
            </div>
          </section>
          </>
        )}


      </div>
      <MarketplaceFooter />

      <style dangerouslySetInnerHTML={{
        __html: `
        /* HERO SLIDER STYLES */
        .hero-slider-section {
          position: relative;
          overflow: hidden;
          background: #f8fafc;
          margin-bottom: 20px;
        }

        .hero-slider-track {
          display: flex;
          width: 100%;
          transition: transform 0.6s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .hero-slide {
          min-width: 100%;
          height: 500px;
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          overflow: hidden;
          background-size: cover;
          background-position: center;
        }

        @media (max-width: 1024px) {
          .hero-slide { height: 420px; }
        }

        @media (max-width: 768px) {
          .hero-slide { height: 350px; }
        }

        @media (max-width: 480px) {
          .hero-slide { height: 280px; }
        }

        .hero-slide-overlay {
          position: absolute;
          inset: 0;
          background: radial-gradient(circle at center, rgba(0,0,0,0.4) 0%, rgba(0,0,0,0.6) 100%);
          z-index: 1;
        }

        .hero-slide-skeleton {
          background: #e2e8f0;
          min-width: 100%;
          height: 500px;
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          overflow: hidden;
        }

        .skeleton-pulse {
          position: absolute;
          inset: 0;
          background: linear-gradient(90deg, #e2e8f0 0%, #f1f5f9 50%, #e2e8f0 100%);
          background-size: 200% 100%;
          animation: pulse-bg 1.5s infinite;
        }

        @keyframes pulse-bg {
          0% { background-position: 100% 0; }
          100% { background-position: -100% 0; }
        }

        .hero-slide-fallback {
          background: linear-gradient(135deg, #6366f1 0%, #4338ca 100%);
        }

        .hero-content-centered {
          position: relative;
          z-index: 2;
          width: 100%;
          padding: 0 20px;
          display: flex;
          justify-content: center;
          align-items: center;
          text-align: center;
        }

        .hero-text-box-centered {
          max-width: 800px;
          margin: 0 auto;
        }

        .hero-badge {
          background: rgba(255,255,255,0.2);
          padding: 6px 12px;
          border-radius: 20px;
          font-size: 0.85rem;
          font-weight: 700;
          color: white;
          margin-bottom: 15px;
          display: inline-block;
          text-transform: uppercase;
        }

        .hero-text-box-centered h1 {
          font-size: 3.5rem;
          font-weight: 900;
          margin: 0 0 15px 0;
          line-height: 1.1;
          text-shadow: 0 4px 12px rgba(0,0,0,0.3);
        }

        .hero-text-box-centered p {
          font-size: 1.5rem;
          opacity: 0.95;
          margin-bottom: 35px;
          text-shadow: 0 2px 8px rgba(0,0,0,0.3);
        }

        @media (max-width: 1024px) {
          .hero-text-box-centered h1 { font-size: 2.8rem; }
          .hero-text-box-centered p { font-size: 1.2rem; }
        }

        @media (max-width: 768px) {
          .hero-text-box-centered h1 { font-size: 2.2rem; }
          .hero-text-box-centered p { font-size: 1.1rem; margin-bottom: 25px; }
        }

        @media (max-width: 480px) {
          .hero-text-box-centered h1 { font-size: 1.6rem; }
          .hero-text-box-centered p { font-size: 0.9rem; margin-bottom: 20px; }
          .hero-badge { font-size: 0.7rem; padding: 4px 10px; }
        }

        .slider-dots {
          position: absolute;
          bottom: 20px;
          left: 50%;
          transform: translateX(-50%);
          display: flex;
          gap: 10px;
          z-index: 5;
        }

        .dot {
          width: 12px;
          height: 12px;
          border-radius: 50%;
          background: rgba(255,255,255,0.4);
          border: none;
          cursor: pointer;
          transition: 0.3s;
        }

        .dot.active {
          background: white;
          transform: scale(1.2);
        }

        /* PRODUCT ROW ARROW STYLES */
        .row-relative-container {
          position: relative;
          width: 100%;
        }

        .row-arrow {
          position: absolute;
          top: 50%;
          transform: translateY(-50%);
          width: 45px;
          height: 45px;
          background: #2563eb;
          border: none;
          border-radius: 50%;
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          z-index: 10;
          box-shadow: 0 4px 12px rgba(0,0,0,0.15);
          transition: 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .row-arrow:hover {
          background: #1d4ed8;
          transform: translateY(-50%) scale(1.1);
        }

        .row-arrow span {
          font-size: 2.5rem;
          line-height: 1;
          margin-top: -4px;
        }

        .row-arrow.prev { left: -22px; }
        .row-arrow.next { right: -22px; }


        .section-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 20px;
          margin-top: 50px;
          padding-bottom: 15px;
          border-bottom: 2px solid #f3f4f6;
        }

        .section-header h2 {
          font-size: 1.8rem;
          font-weight: 800;
          color: #111;
          margin: 0;
        }

        .section-subtitle {
          font-size: 1rem;
          color: #6b7280;
          margin: 5px 0 0 0;
        }

        .product-row-scroll {
          display: flex;
          overflow-x: auto;
          gap: 20px;
          padding: 10px 0;
          scroll-snap-type: x mandatory;
        }

        .row-item {
          flex: 0 0 280px;
          scroll-snap-align: start;
        }

        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }

        .cat-img-wrapper {
          width: 100%;
          height: 120px;
          background: #f3f4f6;
          border-radius: 8px;
          margin-bottom: 15px;
          overflow: hidden;
        }

        .cat-img-placeholder {
          width: 100%;
          height: 100%;
          object-fit: cover;
          opacity: 0.8;
        }

        .view-all-link {
          background: #f3f4f6;
          color: #4b5563;
          text-decoration: none;
          padding: 8px 15px;
          border-radius: 6px;
          font-weight: 600;
          font-size: 0.9rem;
        }

        .cat-box {
          background: white;
          padding: 15px;
          border-radius: 15px;
          text-align: center;
          text-decoration: none;
          transition: 0.3s;
          border: 1px solid #e5e7eb;
        }

        .cat-box:hover {
          border-color: var(--mk-primary);
          transform: translateY(-5px);
          box-shadow: 0 10px 20px rgba(0,0,0,0.05);
        }

        .cat-box span {
          font-weight: 800;
          color: #111;
          font-size: 1.1rem;
        }

        .marketplace-footer {
          background: #111;
          color: white;
          padding: 40px 0;
          text-align: center;
          font-size: 0.9rem;
        }

        @media (max-width: 768px) {
          .row-arrow { display: none; }
          .hero-content { padding: 0 20px; }
          
          .section-header { margin-top: 30px; margin-bottom: 15px; }
          .section-header h2 { font-size: 1.3rem; }
          .section-subtitle { font-size: 0.8rem; }
          .row-item { flex: 0 0 190px; }
        }

        @media (max-width: 480px) {
          .hero-content { padding: 0 16px; }
          .premium-button { padding: 10px 18px; font-size: 0.8rem; }
          .row-item { flex: 0 0 135px; }
          .product-row-scroll { gap: 8px; }
          .section-header h2 { font-size: 1.2rem; }
          .section-header { margin-top: 24px; padding-bottom: 10px; }
        }
      `}} />
    </div>
  );
};

export default HomePage;
