import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';

const Modal = ({ isOpen, onClose, title, children, size = 'md', zIndex = 'z-[9999]', errorMessage, onClearError }) => {
  // Auto-dismiss error after 5 seconds
  useEffect(() => {
    if (errorMessage && onClearError) {
      const timer = setTimeout(() => {
        onClearError();
      }, 5000);
      
      return () => clearTimeout(timer);
    }
  }, [errorMessage, onClearError]);

  if (!isOpen) return null;

  const sizeClasses = {
    sm: 'sm:max-w-md',
    md: 'sm:max-w-lg',
    lg: 'sm:max-w-2xl',
    xl: 'sm:max-w-4xl',
    '2xl': 'sm:max-w-6xl',
    full: 'sm:max-w-[95vw]'
  };

  const modalContent = (
    <div className={`fixed inset-0 ${zIndex} overflow-hidden font-sans`}>
      {/* Mobile: Full screen, Desktop: Centered */}
      <div className="flex items-center justify-center min-h-screen p-4">
        {/* Overlay */}
        <div
          className="fixed inset-0 transition-opacity bg-slate-900/40 backdrop-blur-md"
          onClick={onClose}
        ></div>

        {/* Modal content container */}
        <div className={`relative bg-white dark:bg-slate-800 text-left shadow-2xl transform transition-all w-full
          rounded-2xl sm:my-8 ${sizeClasses[size]}
          max-h-[90vh] flex flex-col border border-white dark:border-slate-700 animate-in zoom-in-95 duration-200`}>
          
          {/* Error Message Banner - Sticky at top with animation */}
          {errorMessage && (
            <div className="sticky top-0 z-10 bg-red-50 dark:bg-red-900/30 border-b-2 border-red-200 dark:border-red-800 px-4 sm:px-6 py-4 flex items-start gap-3 animate-slideDown">
              <svg className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div className="flex-1">
                <p className="text-sm font-medium text-red-800 dark:text-red-300">{errorMessage}</p>
              </div>
              {onClearError && (
                <button
                  type="button"
                  onClick={onClearError}
                  className="text-red-400 hover:text-red-600 dark:hover:text-red-300 transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
          )}

          {/* Header - Fixed */}
          <div className="relative z-50 bg-white dark:bg-slate-800 px-4 sm:px-6 pt-4 sm:pt-6 pb-4 border-b border-slate-100 dark:border-slate-700 flex-shrink-0 transition-colors">
            <div className="flex items-center justify-between">
              <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">{title}</h3>
              <button
                onClick={onClose}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
          
          {/* Content - Scrollable */}
          <div className="flex-1 overflow-y-auto overflow-x-visible px-4 sm:px-6 py-4 text-slate-700 dark:text-slate-300 transition-colors">
            {children}
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};

export default Modal;
