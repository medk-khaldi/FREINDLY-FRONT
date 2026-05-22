import React from 'react';
import { useLoading } from '../contexts/LoadingContext';

const GlobalLoadingOverlay = () => {
  const { isLoading, message } = useLoading();

  if (!isLoading) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="relative">
        {/* Outer Ring */}
        <div className="w-20 h-20 border-4 border-white/20 border-t-white rounded-full animate-spin"></div>
        
        {/* Inner Pulse */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-10 h-10 bg-blue-600 rounded-full animate-pulse shadow-lg shadow-blue-500/50"></div>
        </div>
      </div>
      
      {message && (
        <p className="mt-6 text-white font-black text-lg uppercase tracking-widest animate-pulse drop-shadow-md px-6 text-center">
          {message}
        </p>
      )}

      <style jsx>{`
        @keyframes fade-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .animate-fade-in {
          animation: fade-in 0.2s ease-out forwards;
        }
      `}</style>
    </div>
  );
};

export default GlobalLoadingOverlay;
