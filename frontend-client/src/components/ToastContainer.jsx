import React, { useEffect, useState } from 'react';
import { useToast } from '../contexts/ToastContext';
import '../styles/toast.css';

const ToastContainer = () => {
  const { toasts, removeToast, confirmModal } = useToast();

  return (
    <>
      <div className="toast-container">
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onRemove={() => removeToast(toast.id)} />
        ))}
      </div>

      {confirmModal && (
        <div className="toast-confirm-overlay">
          <div className="toast-confirm-card">
            <div className="toast-confirm-icon">❓</div>
            <h3 className="toast-confirm-title">{confirmModal.title}</h3>
            <p className="toast-confirm-message">{confirmModal.message}</p>
            <div className="toast-confirm-actions">
              <button 
                onClick={confirmModal.onCancel}
                className="toast-confirm-btn toast-confirm-btn-cancel"
              >
                Annuler
              </button>
              <button 
                onClick={confirmModal.onConfirm}
                className="toast-confirm-btn toast-confirm-btn-confirm"
              >
                Confirmer
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

const ToastItem = ({ toast, onRemove }) => {
  const [progress, setProgress] = useState(100);

  useEffect(() => {
    if (toast.duration === Infinity) return;
    
    const interval = 10;
    const step = (interval / toast.duration) * 100;
    
    const timer = setInterval(() => {
      setProgress((prev) => Math.max(0, prev - step));
    }, interval);

    return () => clearInterval(timer);
  }, [toast.duration]);

  const getIcon = (type) => {
    switch (type) {
      case 'success': return '✅';
      case 'error': return '❌';
      case 'warning': return '⚠️';
      case 'info': return 'ℹ️';
      default: return '🔔';
    }
  };

  return (
    <div className={`toast-item toast-${toast.type} ${toast.exiting ? 'exiting' : ''}`}>
      <div className="toast-icon">
        {getIcon(toast.type)}
      </div>
      <div className="toast-content">
        {toast.message}
      </div>
      <button onClick={onRemove} className="toast-close">
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
      {toast.duration !== Infinity && (
        <div className="toast-progress">
          <div 
            className="toast-progress-bar" 
            style={{ width: `${progress}%`, transition: 'width 10ms linear' }}
          ></div>
        </div>
      )}
    </div>
  );
};

export default ToastContainer;
