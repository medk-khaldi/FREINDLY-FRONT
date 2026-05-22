import React from 'react';
import { useCart } from '../contexts/CartContext';

const CartNotification = () => {
  const { notification, setNotification } = useCart();

  if (!notification) return null;

  return (
    <div className="fixed top-24 right-6 z-[3000] animate-in fade-in slide-in-from-top-4 duration-300">
      <div className="bg-white border border-gray-100 shadow-2xl rounded-xl p-4 flex items-center gap-4 max-w-sm">
        {/* Success Icon */}
        <div className="flex-shrink-0 w-10 h-10 bg-green-50 rounded-full flex items-center justify-center">
          <svg className="w-6 h-6 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
          </svg>
        </div>

        {/* Text */}
        <div className="flex-1">
          <p className="text-sm font-bold text-gray-800 leading-tight">
            <span className="text-blue-600">{notification}</span> a bien été ajouté au panier !
          </p>
        </div>

        {/* Close button */}
        <button 
          onClick={() => setNotification(null)}
          className="text-gray-400 hover:text-gray-600 transition-colors"
        >
          <span className="text-xl">×</span>
        </button>
      </div>
      
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes slideInDown {
          from { transform: translateY(-20px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        .animate-in { animation: slideInDown 0.3s ease-out; }
      `}} />
    </div>
  );
};

export default CartNotification;
