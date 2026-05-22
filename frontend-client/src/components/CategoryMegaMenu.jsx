import React from 'react';
import { Link } from 'react-router-dom';

const CategoryMegaMenu = ({ category, isOpen }) => {
  if (!isOpen || !category || !category.subcategories || category.subcategories.length === 0) return null;

  return (
    <div className="category-mega-menu">
      <div className="mega-menu-inner-container">

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-12 gap-y-16">
          {category.subcategories.map((l2) => (
            <div key={l2._id} className="mega-column">
              <h3 className="text-[13px] font-black text-blue-600 uppercase tracking-wider mb-6 pb-2 border-b border-gray-100">

                <Link to={`/search?category=${l2._id}`} className="hover:text-blue-800 transition-colors">
                  {l2.nom}
                </Link>
              </h3>
              <ul className="space-y-2.5">
                {l2.subcategories && l2.subcategories.map((l3) => (
                  <li key={l3._id}>
                    <Link 
                      to={`/search?category=${l3._id}`} 
                      className="text-[13px] font-medium text-gray-500 hover:text-blue-600 hover:translate-x-1 transition-all inline-block"
                    >
                      {l3.nom}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .category-mega-menu {
          position: absolute;
          top: 100%;
          left: 0;
          right: 0;
          background: white;
          box-shadow: 0 40px 60px -15px rgba(0, 0, 0, 0.2);
          border-top: 2px solid rgba(255, 255, 255, 0.1); /* Transparent top edge */
          z-index: 1000;
          max-height: 80vh;

          overflow-y: auto;
          pointer-events: auto;
          animation: megaMenuSlideDown 0.35s cubic-bezier(0.16, 1, 0.3, 1);
          transform-origin: top;
          padding-top: 10px;
          padding-bottom: 25px;



        }

        .mega-menu-inner-container {
          max-width: 1400px;
          margin: 0 auto;
          padding: 0 40px;
        }

        @keyframes megaMenuSlideDown {
          from {
            opacity: 0;
            transform: translateY(-12px) scaleY(0.98);
          }
          to {
            opacity: 1;
            transform: translateY(0) scaleY(1);
          }
        }

        .category-mega-menu::-webkit-scrollbar { width: 6px; }
        .category-mega-menu::-webkit-scrollbar-track { background: #f8fafc; }
        .category-mega-menu::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 10px; }
        .category-mega-menu::-webkit-scrollbar-thumb:hover { background: #cbd5e1; }

        .mega-column h3 {
          position: relative;
        }

        .mega-column h3::after {
          content: '';
          position: absolute;
          bottom: -2px;
          left: 0;
          width: 30px;
          height: 2px;
          background: #2563eb;
        }
      `}} />
    </div>
  );
};

export default CategoryMegaMenu;
