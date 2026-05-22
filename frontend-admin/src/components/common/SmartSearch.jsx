import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { getImageUrl } from '../../utils/imageUtils';

const SmartSearch = ({
  value,
  onChange,
  options = [],
  placeholder = "Rechercher ou créer...",
  displayField = "nom",
  valueField = "_id",
  onCreateNew,
  createLabel = "Créer",
  allowCreate = true,
  className = "",
  disabled = false,
  required = false,
  label,
  error,
  size = "md"
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [displayValue, setDisplayValue] = useState('');
  const [dropdownStyle, setDropdownStyle] = useState({});
  const inputRef = useRef(null);
  const dropdownRef = useRef(null);
  const portalRef = useRef(null);

  const selectedOption = options.find(option => option[valueField] === value);

  useEffect(() => {
    if (selectedOption) {
      setDisplayValue(selectedOption[displayField]);
      setSearchTerm('');
    } else if (value === '' || value === null || value === undefined) {
      setDisplayValue('');
      setSearchTerm('');
    }
  }, [selectedOption, value, displayField]);

  const filteredOptions = options.filter(option =>
    option[displayField]?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Calcule la position fixe du dropdown en fonction de l'input
  const computeDropdownPosition = useCallback(() => {
    if (!inputRef.current) return;
    const rect = inputRef.current.getBoundingClientRect();
    const viewportHeight = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    const spaceBelow = viewportHeight - rect.bottom;
    const maxH = Math.min(280, window.innerWidth < 640 ? 220 : 240);

    if (spaceBelow < maxH + 8 && rect.top > maxH + 8) {
      // Pas assez de place en bas, mais assez en haut -> ouvrir vers le haut
      setDropdownStyle({
        position: 'fixed',
        bottom: viewportHeight - rect.top + 4,
        left: rect.left,
        width: rect.width,
        zIndex: 99999,
        maxHeight: maxH,
      });
    } else {
      // Ouvrir vers le bas (par défaut)
      setDropdownStyle({
        position: 'fixed',
        top: rect.bottom + 4,
        left: rect.left,
        width: rect.width,
        zIndex: 99999,
        maxHeight: maxH,
      });
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    computeDropdownPosition();

    const handleUpdate = () => computeDropdownPosition();
    window.addEventListener('resize', handleUpdate);
    window.addEventListener('scroll', handleUpdate, true);
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', handleUpdate);
      window.visualViewport.addEventListener('scroll', handleUpdate);
    }
    return () => {
      window.removeEventListener('resize', handleUpdate);
      window.removeEventListener('scroll', handleUpdate, true);
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', handleUpdate);
        window.visualViewport.removeEventListener('scroll', handleUpdate);
      }
    };
  }, [isOpen, computeDropdownPosition]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      const isInsideInput = dropdownRef.current && dropdownRef.current.contains(event.target);
      const isInsidePortal = portalRef.current && portalRef.current.contains(event.target);
      if (!isInsideInput && !isInsidePortal) {
        setIsOpen(false);
        if (!selectedOption && searchTerm) setSearchTerm('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [selectedOption, searchTerm]);

  const handleInputChange = (e) => {
    const newValue = e.target.value;
    setSearchTerm(newValue);
    setDisplayValue(newValue);
    setIsOpen(true);
    if (newValue === '') onChange('');
  };

  const handleOptionSelect = (option) => {
    onChange(option[valueField]);
    setDisplayValue(option[displayField]);
    setSearchTerm('');
    setIsOpen(false);
    inputRef.current?.blur();
  };

  const handleCreateNew = () => {
    if (searchTerm.trim() && onCreateNew) {
      onCreateNew(searchTerm.trim());
      setSearchTerm('');
      setIsOpen(false);
    }
  };

  const handleInputFocus = () => {
    setIsOpen(true);
    if (selectedOption) {
      setSearchTerm(selectedOption[displayField]);
      setDisplayValue(selectedOption[displayField]);
    }
    // Sur mobile: scroller l'input pour qu'il reste visible au-dessus du clavier
    if (window.innerWidth < 640) {
      setTimeout(() => {
        inputRef.current?.scrollIntoView({ behavior: 'auto', block: 'start' });
        setTimeout(computeDropdownPosition, 100);
      }, 100);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredOptions.length === 1) {
        handleOptionSelect(filteredOptions[0]);
      } else if (searchTerm.trim() && allowCreate && onCreateNew) {
        handleCreateNew();
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      setSearchTerm('');
      if (selectedOption) setDisplayValue(selectedOption[displayField]);
    }
  };

  const listMaxHeight = dropdownStyle.maxHeight ? dropdownStyle.maxHeight - 44 : 196;

  const dropdownContent = isOpen ? createPortal(
    <div
      ref={portalRef}
      style={{
        position: dropdownStyle.position,
        top: dropdownStyle.top,
        bottom: dropdownStyle.bottom,
        left: dropdownStyle.left,
        width: dropdownStyle.width,
        zIndex: dropdownStyle.zIndex,
      }}
      className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl shadow-2xl overflow-hidden"
    >
      {filteredOptions.length > 0 && (
        <div className="bg-gradient-to-r from-gray-50 to-gray-100 dark:from-slate-800 dark:to-slate-900 px-4 py-2 border-b border-gray-200 dark:border-slate-700 text-xs text-gray-600 dark:text-slate-400 font-medium">
          {filteredOptions.length} résultat{filteredOptions.length > 1 ? 's' : ''} trouvé{filteredOptions.length > 1 ? 's' : ''}
        </div>
      )}

      {filteredOptions.length > 0 ? (
        <div style={{ maxHeight: listMaxHeight }} className="overflow-y-auto overscroll-contain">
          {filteredOptions.map((option, index) => (
            <button
              key={option[valueField]}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                handleOptionSelect(option);
              }}
              className={`w-full text-left px-4 py-3 transition-colors duration-150 border-l-4 ${
                option[valueField] === value
                  ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 border-l-blue-500 font-medium'
                  : 'text-gray-700 dark:text-slate-300 bg-white dark:bg-slate-800 border-l-transparent hover:bg-gray-50 dark:hover:bg-slate-700 hover:text-gray-900 dark:hover:text-white hover:border-l-gray-300 dark:hover:border-l-slate-500'
              } ${index !== filteredOptions.length - 1 ? 'border-b border-gray-100 dark:border-slate-700' : ''}`}
            >
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3">
                    {option.image && (
                      <div className="w-10 h-10 rounded-lg overflow-hidden flex-shrink-0 border border-gray-100 bg-gray-50 shadow-sm">
                        <img
                          src={getImageUrl(option.image)}
                          alt={option[displayField]}
                          className="w-full h-full object-contain"
                          onError={(e) => { e.target.onerror = null; e.target.src = 'https://via.placeholder.com/40?text=P'; }}
                        />
                      </div>
                    )}
                    <div className="flex-1 min-w-0 flex flex-col">
                      <div className="font-medium text-sm truncate text-gray-900 dark:text-white">
                        {option[displayField]}
                      </div>
                      <div className="flex flex-wrap gap-x-2 gap-y-1 mt-0.5">
                        {option.symbole && (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-100">
                            {option.symbole}
                          </span>
                        )}
                        {option.quantite_unitaire && (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-100">
                            {option.quantite_unitaire} unités
                          </span>
                        )}
                        {option.volume && (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-orange-50 text-orange-700 border border-orange-100">
                            {option.volume}
                          </span>
                        )}
                        {option.subLabel && (
                          <span className="text-[11px] text-gray-500 truncate max-w-xs font-medium">
                            {option.subLabel}
                          </span>
                        )}
                        {option.adresse && (
                          <span className="text-[11px] text-gray-500 truncate max-w-xs flex items-center gap-1">
                            <span className="text-gray-400">📍</span> {option.adresse}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
                {option[valueField] === value && (
                  <div className="ml-3 flex-shrink-0">
                    <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                      <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                  </div>
                )}
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="py-8 px-4 text-center">
          <div className="w-12 h-12 mx-auto mb-3 bg-gray-100 rounded-full flex items-center justify-center">
            <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <p className="text-gray-500 text-sm font-medium">Aucun résultat trouvé</p>
          <p className="text-gray-400 text-xs mt-1">Essayez un autre terme de recherche</p>
        </div>
      )}

      {searchTerm.trim() && allowCreate && onCreateNew && (
        <div className="border-t border-gray-200 bg-gray-50">
          <button
            type="button"
            onClick={handleCreateNew}
            className="w-full text-left px-4 py-3 text-green-600 hover:bg-green-50 transition-all duration-150 ease-in-out flex items-center gap-3 font-medium"
          >
            <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
              <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            </div>
            <div>
              <div className="text-sm">{createLabel} "{searchTerm}"</div>
              <div className="text-xs text-gray-500">Créer un nouveau point de vente</div>
            </div>
          </button>
        </div>
      )}
    </div>,
    document.body
  ) : null;

  return (
    <div className="relative" ref={dropdownRef}>
      {label && (
        <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}

      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          value={isOpen ? searchTerm : displayValue}
          onChange={handleInputChange}
          onFocus={handleInputFocus}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          required={required}
          className={`w-full border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-slate-500 ${size === 'sm' ? 'p-2 text-sm' : 'p-3'} ${
            (displayValue || searchTerm) && !disabled ? 'pr-16' : 'pr-10'
          } focus:ring-2 focus:ring-green-500 focus:border-green-500 ${
            error ? 'border-red-300 focus:ring-red-500 focus:border-red-500' : ''
          } ${disabled ? 'bg-gray-100 dark:bg-slate-900/50 cursor-not-allowed' : ''} ${className}`}
        />

        {(displayValue || searchTerm) && !disabled && (
          <button
            type="button"
            onClick={() => {
              onChange('');
              setDisplayValue('');
              setSearchTerm('');
              setIsOpen(false);
              inputRef.current?.focus();
            }}
            className="absolute inset-y-0 right-8 flex items-center px-1 text-gray-400 hover:text-gray-600 transition-colors"
            title="Effacer"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}

        <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
          <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>

        {selectedOption && !isOpen && !displayValue && !searchTerm && (
          <div className="absolute inset-y-0 right-8 flex items-center">
            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-700">
              ✓
            </span>
          </div>
        )}
      </div>

      {dropdownContent}

      {error && (
        <p className="mt-1 text-sm text-red-600">{error}</p>
      )}
    </div>
  );
};

export default SmartSearch;