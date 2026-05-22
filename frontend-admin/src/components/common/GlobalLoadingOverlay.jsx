import React from 'react';
import { useLoading } from '../../contexts/LoadingContext';

const GlobalLoadingOverlay = () => {
  const { isLoading, message } = useLoading();

  if (!isLoading) return null;

  return (
    <div className="fixed inset-0 z-[10000] flex flex-col items-center justify-center bg-slate-900/60 backdrop-blur-md animate-fade-in">
      <div className="relative">
        {/* Admin Spinner - Sleeker for professional dashboard */}
        <div className="w-24 h-24 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin"></div>
        
        {/* Inner static branding or pulse */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-12 h-12 bg-indigo-500/10 rounded-2xl flex items-center justify-center">
             <div className="w-4 h-4 bg-indigo-500 rounded-full animate-ping"></div>
          </div>
        </div>
      </div>
      
      {message && (
        <div className="mt-8 flex flex-col items-center">
            <p className="text-white font-black text-xl tracking-[0.2em] uppercase text-center max-w-md px-4 drop-shadow-lg">
                {message}
            </p>
            <div className="mt-4 w-12 h-1 bg-indigo-500 rounded-full animate-pulse"></div>
        </div>
      )}

      <style jsx>{`
        @keyframes fade-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .animate-fade-in {
          animation: fade-in 0.3s ease-out forwards;
        }
      `}</style>
    </div>
  );
};

export default GlobalLoadingOverlay;
