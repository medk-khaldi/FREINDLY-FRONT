import React from 'react';
import Modal from './Modal';

const FilterModal = ({ isOpen, onClose, onApply, onReset, children, title = "Filtres" }) => {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} size="md">
      <div className="space-y-4">
        {children}
        
        <div className="flex gap-3 pt-4 border-t border-gray-200 dark:border-slate-700 transition-colors">
          <button
            onClick={onReset}
            className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 dark:text-slate-300 bg-gray-100 dark:bg-slate-700 hover:bg-gray-200 dark:hover:bg-slate-600 rounded-lg transition-colors"
          >
            Réinitialiser
          </button>
          <button
            onClick={onApply}
            className="flex-1 px-4 py-2 text-sm font-medium text-white bg-blue-500 hover:bg-blue-600 rounded-lg transition-colors"
          >
            Appliquer
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default FilterModal;
