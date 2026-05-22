import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';

const Modal = ({ isOpen, onClose, title, children, size = 'md', zIndex = 'z-[9999]', errorMessage, onClearError }) => {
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
      <div className="flex items-end sm:items-center justify-center min-h-screen p-0 sm:p-4">
        <div
          className="fixed inset-0 transition-opacity bg-slate-200/40 backdrop-blur-md"
          onClick={onClose}
        ></div>
        <div className={`relative inline-block align-bottom bg-white text-left shadow-2xl transform transition-all w-full
          sm:rounded-xl sm:my-8 sm:align-middle ${sizeClasses[size]}
          max-h-screen sm:max-h-[90vh] flex flex-col border border-slate-200 animate-in zoom-in-95 duration-200`}>

          {errorMessage && (
            <div className="sticky top-0 z-10 bg-red-50 border-b-2 border-red-200 px-4 sm:px-6 py-4 flex items-start gap-3">
              <svg className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div className="flex-1">
                <p className="text-sm font-medium text-red-800">{errorMessage}</p>
              </div>
              {onClearError && (
                <button type="button" onClick={onClearError} className="text-red-400 hover:text-red-600 transition-colors">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
          )}

          <div className="bg-white px-4 sm:px-6 pt-4 sm:pt-6 pb-4 border-b border-slate-100 flex-shrink-0">
            <div className="flex items-center justify-between">
              <h3 className="text-lg sm:text-xl font-bold text-slate-900">{title}</h3>
              <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors p-2 rounded-lg hover:bg-slate-50">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto overflow-x-visible px-4 sm:px-6 py-4 text-slate-700">
            {children}
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};

export default Modal;
