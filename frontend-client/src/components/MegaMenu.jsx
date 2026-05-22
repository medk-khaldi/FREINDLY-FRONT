import React, { useState, useEffect } from 'react';
import '../styles/Marketplace.css';

const MegaMenu = ({ isOpen, categories }) => {
  const [activeL1, setActiveL1] = useState(null);

  // Set first category as active by default when menu opens
  useEffect(() => {
    if (isOpen && categories.length > 0 && !activeL1) {
      setActiveL1(categories[0]);
    }
  }, [isOpen, categories, activeL1]);

  if (!isOpen) return null;

  return (
    <div className="mega-menu-overlay animate-in fade-in zoom-in-95 duration-200">
      <div className="mega-menu-wrapper">
        {categories.length === 0 ? (
          <div className="loading-state">
            <div className="animate-pulse flex space-x-4">
              <div className="rounded-full bg-slate-200 h-10 w-10"></div>
              <div className="flex-1 space-y-6 py-1">
                <div className="h-2 bg-slate-200 rounded"></div>
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-4">
                    <div className="h-2 bg-slate-200 rounded col-span-2"></div>
                    <div className="h-2 bg-slate-200 rounded col-span-1"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="mega-menu-split">
            {/* Sidebar L1 (Rayons) */}
            <div className="mega-menu-sidebar custom-scrollbar">
              <div className="sidebar-header">
                PARCOURIR LES RAYONS
              </div>
              <ul className="l1-list">
                {categories.map((cat) => (
                  <li 
                    key={cat._id} 
                    className={`l1-item ${activeL1?._id === cat._id ? 'active' : ''}`}
                    onMouseEnter={() => setActiveL1(cat)}
                  >
                    <span className="truncate pr-2">{cat.nom}</span>
                    <svg className={`w-4 h-4 transition-transform duration-300 flex-shrink-0 ${activeL1?._id === cat._id ? 'text-blue-600 translate-x-1 opacity-100' : 'text-slate-300 opacity-0 -translate-x-2'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                    </svg>
                  </li>
                ))}
              </ul>
            </div>

            {/* Content L2 (Divisions) & L3 (Segments) */}
            <div className="mega-menu-content-area custom-scrollbar">
              {activeL1 ? (
                <div className="mega-menu-content-inner animate-in fade-in slide-in-from-right-4 duration-300">
                  <div className="flex items-center justify-between mb-8 pb-4 border-b border-slate-100">
                    <h2 
                      className="text-2xl font-black text-slate-900 cursor-pointer hover:text-blue-600 transition-colors flex items-center gap-3 group"
                      onClick={() => window.location.href = `/search?category=${activeL1._id}`}
                    >
                      {activeL1.nom}
                      <svg className="w-6 h-6 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                      </svg>
                    </h2>
                  </div>
                  
                  <div className="mega-menu-grid">
                    {activeL1.subcategories && activeL1.subcategories.length > 0 ? (
                      activeL1.subcategories.map((l2) => (
                        <div key={l2._id} className="mega-menu-column">
                          <h3 className="l2-title group flex items-center justify-between cursor-pointer" onClick={() => window.location.href = `/search?category=${l2._id}`}>
                            <span className="group-hover:text-blue-600 transition-colors">{l2.nom}</span>
                          </h3>
                          <ul className="l3-list">
                            {l2.subcategories && l2.subcategories.length > 0 ? (
                              l2.subcategories.map((l3) => (
                                <li key={l3._id}>
                                  <a href={`/search?category=${l3._id}`} className="l3-item">
                                    {l3.nom}
                                  </a>
                                </li>
                              ))
                            ) : (
                              <li className="text-[12px] text-slate-400 font-medium italic py-1">Aucune sous-catégorie</li>
                            )}
                          </ul>
                        </div>
                      ))
                    ) : (
                      <div className="empty-category">
                        <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                          <svg className="w-8 h-8 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>
                        </div>
                        <p className="text-slate-500 font-medium">Le rayon <strong>{activeL1.nom}</strong> est en cours d'approvisionnement.</p>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="select-prompt">
                  <svg className="w-12 h-12 text-slate-200 mb-4 animate-bounce" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" /></svg>
                  Survolez un rayon pour explorer notre catalogue
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .mega-menu-overlay {
          position: absolute;
          top: 100%;
          left: 0;
          background: white;
          box-shadow: 0 20px 40px -10px rgba(0, 0, 0, 0.15), 0 10px 20px -10px rgba(0, 0, 0, 0.1);
          border-radius: 0 0 16px 16px;
          border: 1px solid #f1f5f9;
          border-top: none;
          z-index: 1000;
          min-width: 1000px; /* Wider for 4 columns */
          overflow: hidden;
        }

        .mega-menu-wrapper {
          padding: 0;
          width: 100%;
          min-height: 500px;
        }

        .mega-menu-split {
          display: flex;
          min-height: 500px;
        }

        .mega-menu-sidebar {
          width: 280px;
          background: #f8fafc;
          border-right: 1px solid #e2e8f0;
          display: flex;
          flex-direction: column;
          overflow-y: auto;
          max-height: 600px;
        }

        .sidebar-header {
          padding: 20px 24px;
          font-weight: 900;
          font-size: 0.75rem;
          color: #64748b;
          border-bottom: 1px solid #e2e8f0;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          position: sticky;
          top: 0;
          background: #f8fafc;
          z-index: 10;
        }

        .l1-list {
          list-style: none;
          padding: 8px 0;
          margin: 0;
          flex: 1;
        }

        .l1-item {
          padding: 14px 24px;
          cursor: pointer;
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 0.9rem;
          font-weight: 700;
          color: #475569;
          transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
          border-left: 4px solid transparent;
        }

        .l1-item:hover, .l1-item.active {
          background: white;
          color: #1e40af; /* Deeper blue for active state */
          border-left-color: #2563eb; /* Blue border */
          box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.03);
        }

        .mega-menu-content-area {
          flex: 1;
          padding: 40px 48px;
          background: white;
          overflow-y: auto;
          max-height: 600px;
        }

        .mega-menu-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr); /* 4 columns for a broader layout */
          gap: 40px 30px;
          align-items: start;
        }

        .l2-title {
          font-size: 0.9rem;
          font-weight: 800;
          color: #0f172a;
          margin-bottom: 16px;
          padding-bottom: 12px;
          border-bottom: 2px solid #f1f5f9;
          text-transform: uppercase;
          letter-spacing: 0.02em;
        }

        .l3-list {
          list-style: none;
          padding: 0;
          margin: 0;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .l3-item {
          font-size: 0.85rem;
          color: #64748b;
          text-decoration: none;
          transition: all 0.2s;
          display: block;
          font-weight: 500;
          line-height: 1.4;
        }

        .l3-item:hover {
          color: #2563eb;
          transform: translateX(6px);
        }

        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #94a3b8; }

        .loading-state, .empty-category, .select-prompt {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          height: 100%;
          min-height: 400px;
          color: #94a3b8;
          font-size: 0.95rem;
        }
      `}} />
    </div>
  );
};

export default MegaMenu;

