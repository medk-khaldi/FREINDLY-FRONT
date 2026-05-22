import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useChat } from '../contexts/ChatContext';

const MarketplaceFooter = () => {
  const { setIsChatOpen } = useChat();

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="footer-root mt-auto">


      {/* Main Footer */}
      <div className="footer-main">
        <div className="container mx-auto px-4">
          <div className="footer-columns">
            {/* Column 1: Brand + Social */}
            <div className="footer-col footer-col-brand">
              <Link to="/" className="footer-logo" onClick={scrollToTop}>
                <span className="footer-logo-text">PLATFORM</span>
                <span className="footer-logo-dot">.cloud</span>
              </Link>
              <p className="footer-desc">
                Votre destination n°1 pour tous vos besoins quotidiens. Livraison rapide, produits frais et service client exceptionnel.
              </p>
              <p className="footer-follow-label">Suivez-nous</p>
              <div className="footer-socials">
                <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" className="footer-social-btn" aria-label="Facebook">
                  <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
                </a>
                <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="footer-social-btn" aria-label="Instagram">
                  <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>
                </a>
                <a href="https://tiktok.com" target="_blank" rel="noopener noreferrer" className="footer-social-btn" aria-label="TikTok">
                  <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24"><path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 00-.79-.05A6.34 6.34 0 003.15 15.2a6.34 6.34 0 0010.86 4.46V13a8.28 8.28 0 005.58 2.16V11.7a4.84 4.84 0 01-3.77-1.8V6.69h3.77z"/></svg>
                </a>
              </div>
            </div>

            {/* Column 2: Navigation */}
            <div className="footer-col">
              <h4 className="footer-heading">Navigation</h4>
              <ul className="footer-links">
                <li><Link to="/" onClick={scrollToTop}>Accueil</Link></li>
                <li><Link to="/search">Tous les Produits</Link></li>
                <li><Link to="/favorites">Mes Favoris</Link></li>
                <li><Link to="/checkout">Mon Panier</Link></li>
                <li><Link to="/profile">Mon Compte</Link></li>
              </ul>
            </div>

            {/* Column 3: Service Client */}
            <div className="footer-col">
              <h4 className="footer-heading">Service Client</h4>
              <ul className="footer-links">
                <li><Link to="/profile">Suivre ma Commande</Link></li>
                <li><button type="button" onClick={() => setIsChatOpen(true)}>Contactez-nous</button></li>
                <li><a href="#">Conditions Générales</a></li>
                <li><a href="#">Politique de Confidentialité</a></li>
                <li><a href="#">FAQ</a></li>
              </ul>
            </div>

            {/* Column 4: Contact Info */}
            <div className="footer-col">
              <h4 className="footer-heading">Contact</h4>
              <div className="footer-contact-list">
                <div className="footer-contact-item">
                  <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                  <span>Tunis, Tunisie</span>
                </div>
                <div className="footer-contact-item">
                  <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                  <a href="tel:+21692627152">+216 92 627 152</a>
                </div>
                <div className="footer-contact-item">
                  <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                  <a href="mailto:contact@platform.cloud">contact@platform.cloud</a>
                </div>
                <div className="footer-contact-item">
                  <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  <span>Lun - Sam: 8h00 - 19h00</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="footer-bottom">
        <div className="container mx-auto px-4">
          <div className="footer-bottom-inner">
            <p className="footer-copyright">© 2026 — PLATFORM.cloud™ · Tous droits réservés.</p>
            <div className="footer-bottom-links">
              <a href="#">Conditions Générales</a>
              <span className="footer-bottom-dot">·</span>
              <a href="#">Confidentialité</a>
              <span className="footer-bottom-dot">·</span>
              <a href="#">Mentions Légales</a>
            </div>
          </div>
        </div>
      </div>

      {/* Scroll to top */}
      <button 
        className="footer-scroll-top" 
        onClick={scrollToTop} 
        aria-label="Retour en haut"
      >
        <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 15l7-7 7 7" /></svg>
      </button>

      <style dangerouslySetInnerHTML={{ __html: `
        .footer-root {
          font-family: inherit;
          position: relative;
        }



        /* ===== MAIN ===== */
        .footer-main {
          background: #1e3a8a;
          padding: 56px 0 40px;
        }
        .footer-columns {
          display: grid;
          grid-template-columns: 1.4fr 1fr 1fr 1.2fr;
          gap: 48px;
        }

        /* Brand col */
        .footer-logo { text-decoration: none; display: inline-block; margin-bottom: 16px; }
        .footer-logo-text { font-size: 1.6rem; font-weight: 900; color: white; letter-spacing: -1px; }
        .footer-logo-dot { color: #f59e0b; font-weight: 900; font-size: 1.6rem; }
        .footer-desc { color: #94a3b8; font-size: 0.85rem; line-height: 1.7; margin-bottom: 20px; }
        .footer-follow-label { color: #64748b; font-size: 0.7rem; font-weight: 800; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 10px; }
        .footer-socials { display: flex; gap: 10px; }
        .footer-social-btn {
          width: 38px; height: 38px;
          background: #1e40af;
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          color: #94a3b8;
          text-decoration: none;
          transition: all 0.25s;
        }
        .footer-social-btn:hover {
          background: #1e40af;
          border-color: #1e40af;
          color: white;
          transform: translateY(-3px);
          box-shadow: 0 6px 20px rgba(30,64,175,0.35);
        }

        /* Link columns */
        .footer-heading {
          color: white;
          font-size: 0.85rem;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 1.5px;
          margin-bottom: 22px;
          position: relative;
          padding-bottom: 12px;
        }
        .footer-heading::after {
          content: '';
          position: absolute;
          bottom: 0; left: 0;
          width: 30px; height: 3px;
          background: #f59e0b;
          border-radius: 3px;
        }
        .footer-links {
          list-style: none;
          padding: 0;
          margin: 0;
        }
        .footer-links li { margin-bottom: 12px; }
        .footer-links a,
        .footer-links button {
          color: #94a3b8;
          text-decoration: none;
          font-size: 0.85rem;
          font-weight: 600;
          transition: all 0.2s;
          background: none;
          border: none;
          padding: 0;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-family: inherit;
        }
        .footer-links a:hover,
        .footer-links button:hover {
          color: #f59e0b;
          padding-left: 6px;
        }

        /* Contact col */
        .footer-contact-list { display: flex; flex-direction: column; gap: 14px; }
        .footer-contact-item {
          display: flex; align-items: flex-start; gap: 10px;
          color: #94a3b8; font-size: 0.85rem; font-weight: 600;
        }
        .footer-contact-item svg { flex-shrink: 0; margin-top: 2px; color: #f59e0b; }
        .footer-contact-item a {
          color: #94a3b8;
          text-decoration: none;
          transition: color 0.2s;
        }
        .footer-contact-item a:hover { color: #f59e0b; }

        /* ===== BOTTOM ===== */
        .footer-bottom {
          background: #172554;
          padding: 18px 0;
        }
        .footer-bottom-inner {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .footer-copyright {
          color: #475569;
          font-size: 0.78rem;
          font-weight: 600;
          margin: 0;
        }
        .footer-bottom-links {
          display: flex; align-items: center; gap: 8px;
        }
        .footer-bottom-links a {
          color: #475569;
          font-size: 0.72rem;
          font-weight: 700;
          text-decoration: none;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          transition: color 0.2s;
        }
        .footer-bottom-links a:hover { color: #f59e0b; }
        .footer-bottom-dot { color: #334155; font-size: 0.8rem; }
        .footer-copyright, .footer-bottom-links a { color: #94a3b8; }

        /* ===== SCROLL TOP ===== */
        .footer-scroll-top {
          position: absolute;
          top: 20px;
          right: 20px;
          width: 36px; height: 36px;
          background: #f59e0b;
          color: white;
          border: none;
          border-radius: 8px;
          display: flex; align-items: center; justify-content: center;
          cursor: pointer;
          box-shadow: 0 4px 12px rgba(0,0,0,0.1);
          transition: all 0.2s ease;
          z-index: 10;
        }
        .footer-scroll-top:hover {
          background: #d97706;
          transform: translateY(-3px);
          box-shadow: 0 6px 16px rgba(0,0,0,0.15);
        }

        /* ===== RESPONSIVE ===== */
        @media (max-width: 1024px) {
          .footer-columns { grid-template-columns: repeat(2, 1fr); gap: 36px; }
        }
        @media (max-width: 640px) {
          .footer-columns { grid-template-columns: 1fr; gap: 32px; text-align: center; }
          .footer-heading::after { left: 50%; transform: translateX(-50%); }
          .footer-socials { justify-content: center; }
          .footer-follow-label { text-align: center; }
          .footer-contact-item { justify-content: center; }
          .footer-bottom-inner { flex-direction: column; gap: 10px; text-align: center; }
        }
      `}} />
    </footer>
  );
};

export default MarketplaceFooter;
