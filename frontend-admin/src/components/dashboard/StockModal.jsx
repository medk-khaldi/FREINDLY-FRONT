import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { getImageUrl } from '../../utils/imageUtils';
import { QrCodeIcon } from '@heroicons/react/24/solid';
import BarcodeScanner from '../common/BarcodeScanner';

/**
 * StockModal Component
 * 
 * Reusable modal for adding or editing stock entries.
 * Supports multiple product lines for additions.
 */
const StockModal = ({
  isOpen,
  onClose,
  onSubmit,
  products = [],
  editingStock = null,
  initialSelectedProduct = null
}) => {
  const [formData, setFormData] = useState({
    produit: '',
    quantite: 0,
    lot_selectionne: '',
    prix_unitaire: ''
  });
  const [multipleProducts, setMultipleProducts] = useState([
    { produit: '', quantite: 0, lot_selectionne: '', prix_unitaire: '' }
  ]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [productSearchTerm, setProductSearchTerm] = useState('');
  const [showProductDropdown, setShowProductDropdown] = useState(false);
  const [productSearchTerms, setProductSearchTerms] = useState({});
  const [errorMessage, setErrorMessage] = useState('');
  const [showScanner, setShowScanner] = useState(false);
  const [activeScanLineIndex, setActiveScanLineIndex] = useState(null);

  // Sync with initial state
  useEffect(() => {
    if (isOpen) {
      setErrorMessage('');
      if (editingStock) {
        // Mode modification
        let lotSelectionne = '';
        let quantiteAffichee = editingStock.quantite || 0;

        if (editingStock.dernier_lot_info && editingStock.dernier_lot_info.lot_id) {
          lotSelectionne = editingStock.dernier_lot_info.lot_id;
          const quantiteUnitaire = editingStock.dernier_lot_info.quantite_unitaire || 1;
          quantiteAffichee = Math.floor(editingStock.quantite / quantiteUnitaire);
        }

        // Trouver le produit complet dans la liste des produits pour avoir les lots
        const productId = editingStock.produit?._id || editingStock.produit;
        const fullProduct = products.find(p => p._id === productId);

        setFormData({
          produit: productId || '',
          quantite: quantiteAffichee,
          lot_selectionne: lotSelectionne,
          prix_unitaire: '' // On ne modifie pas le prix d'un stock existant ici (historique)
        });
        setSelectedProduct(fullProduct || editingStock.produit);
        setProductSearchTerm(fullProduct?.nom || editingStock.produit?.nom || '');
      } else {
        // Mode ajout
        setFormData({ produit: '', quantite: 0, lot_selectionne: '', prix_unitaire: '' });
        setMultipleProducts([{ produit: '', quantite: 0, lot_selectionne: '', prix_unitaire: '' }]);
        setSelectedProduct(initialSelectedProduct);
        setProductSearchTerm(initialSelectedProduct?.nom || '');
        if (initialSelectedProduct) {
          setFormData(prev => ({ ...prev, produit: initialSelectedProduct._id }));
        }
        setProductSearchTerms({});
      }
    }
  }, [isOpen, editingStock, initialSelectedProduct]);

  // Auto-dismiss error
  useEffect(() => {
    if (errorMessage) {
      const timer = setTimeout(() => setErrorMessage(''), 5000);
      return () => clearTimeout(timer);
    }
  }, [errorMessage]);

  const getFilteredProducts = (term) => {
    if (!term) return products.slice(0, 50);
    const search = term.toLowerCase();
    return products.filter(p =>
      p.nom?.toLowerCase().includes(search) ||
      p.marque?.nom?.toLowerCase().includes(search) ||
      p.categorie?.nom?.toLowerCase().includes(search) ||
      p.code?.toLowerCase().includes(search) ||
      p.code_barre?.toLowerCase().includes(search)
    ).slice(0, 50);
  };

  const handleScanDetected = (barcode) => {
    const foundProduct = products.find(p => p.code_barre === barcode || p.code === barcode);
    
    if (foundProduct) {
      if (activeScanLineIndex !== null) {
        handleProductLineChange(activeScanLineIndex, 'produit', foundProduct._id);
        setProductSearchTerms(prev => ({ ...prev, [activeScanLineIndex]: foundProduct.nom }));
      } else {
        handleProductChange(foundProduct._id);
        setProductSearchTerm(foundProduct.nom);
      }
      setShowScanner(false);
      setActiveScanLineIndex(null);
    } else {
      setErrorMessage(`Aucun produit trouvé avec le code ${barcode}.`);
      setShowScanner(false);
      setActiveScanLineIndex(null);
    }
  };

  const handleProductChange = (productId) => {
    const product = products.find(p => p._id === productId);
    setSelectedProduct(product);
    setFormData(prev => ({
      ...prev,
      produit: productId,
      lot_selectionne: ''
    }));
  };

  const handleProductLineChange = (index, field, value) => {
    const updated = [...multipleProducts];
    updated[index][field] = value;
    setMultipleProducts(updated);
  };

  const handleAddProductLine = () => {
    setMultipleProducts([...multipleProducts, { produit: '', quantite: 0, lot_selectionne: '', prix_unitaire: '' }]);
  };

  const handleRemoveProductLine = (index) => {
    if (multipleProducts.length > 1) {
      setMultipleProducts(multipleProducts.filter((_, i) => i !== index));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editingStock) {
      if (!formData.produit) return setErrorMessage('Veuillez sélectionner un produit');
      if (formData.quantite <= 0) return setErrorMessage('La quantité doit être supérieure à 0');
      onSubmit({
        _id: editingStock._id,
        produit: formData.produit,
        quantite: formData.quantite,
        lot_selectionne: formData.lot_selectionne || null,
        prix_unitaire: formData.prix_unitaire || null
      });
    } else {
      const validEntries = multipleProducts.filter(p => p.produit && p.quantite > 0);
      if (validEntries.length === 0) return setErrorMessage('Veuillez ajouter au moins un produit avec une quantité valide');
      
      // We pass the list of valid entries to the parent
      validEntries.forEach(entry => onSubmit(entry));
    }
    onClose();
  };

  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[9999] p-4 transition-all animate-in fade-in duration-200"
      onClick={(e) => e.target === e.currentTarget && setShowProductDropdown(false)}
    >
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden border border-slate-200 dark:border-slate-700 flex flex-col transition-colors">
        {/* Error Header */}
        {errorMessage && (
          <div className="bg-red-50 dark:bg-red-900/20 border-b border-red-100 dark:border-red-800 p-4 flex items-center gap-3 animate-slide-in-top">
            <div className="flex-1 text-sm font-bold text-red-600 dark:text-red-400">{errorMessage}</div>
            <button onClick={() => setErrorMessage('')} className="text-red-400 hover:text-red-600">×</button>
          </div>
        )}

        {/* Modal Header */}
        <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-slate-50/50 dark:bg-slate-900/20 transition-colors">
          <div>
            <h3 className="text-xl font-black text-slate-900 dark:text-white transition-colors">
              {editingStock ? 'Modifier le Stock' : 'Ajouter du Stock'}
            </h3>
            <p className="text-xs text-slate-500 font-medium mt-0.5">Enregistrement des entrées d'inventaire</p>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-all">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
          {editingStock ? (
            /* Mode Modification */
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">Produit Sélectionné</label>
                  <button 
                    type="button"
                    onClick={() => {
                      setActiveScanLineIndex(null);
                      setShowScanner(true);
                    }}
                    className="text-[10px] flex items-center gap-1 px-2 py-1 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-lg border border-indigo-100 dark:border-indigo-800 hover:bg-indigo-100 transition-all font-bold"
                  >
                    <QrCodeIcon className="w-3 h-3" />
                    Scanner
                  </button>
                </div>
                <div className="p-4 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-100 dark:border-slate-700 flex items-center gap-4 transition-colors">
                   <div className="h-12 w-12 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 overflow-hidden shrink-0 flex items-center justify-center">
                      {selectedProduct?.image ? (
                        <img src={getImageUrl(selectedProduct.image)} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <span className="text-indigo-600 font-black text-lg">{selectedProduct?.nom?.charAt(0)}</span>
                      )}
                   </div>
                   <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{selectedProduct?.nom}</p>
                      <p className="text-[10px] text-slate-500 font-medium uppercase">{selectedProduct?.marque?.nom} • {selectedProduct?.categorie?.nom}</p>
                   </div>
                </div>
              </div>

              {selectedProduct?.lots?.length > 0 && (
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Unité de Mesure</label>
                  <select
                    value={formData.lot_selectionne || ''}
                    onChange={(e) => {
                      const newLotId = e.target.value;
                      const units = editingStock.quantite;
                      if (newLotId) {
                        const lot = selectedProduct.lots.find(l => l._id === newLotId);
                        setFormData({ ...formData, lot_selectionne: newLotId, quantite: Math.floor(units / (lot?.quantite_unitaire || 1)) });
                      } else {
                        setFormData({ ...formData, lot_selectionne: '', quantite: units });
                      }
                    }}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-sm font-bold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                  >
                    <option value="">Unités simples</option>
                    {selectedProduct.lots.map(lot => (
                      <option key={lot._id} value={lot._id}>{lot.nom} (×{lot.quantite_unitaire})</option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Quantité</label>
                <input
                  type="number"
                  min="1"
                  value={formData.quantite || ''}
                  onChange={(e) => setFormData({ ...formData, quantite: parseInt(e.target.value, 10) || 0 })}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-sm font-bold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Prix d'achat unitaire (Optionnel - DT)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.prix_unitaire || ''}
                  onChange={(e) => setFormData({ ...formData, prix_unitaire: e.target.value })}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-sm font-bold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                  placeholder="Ex: 12.50"
                />
              </div>
            </div>
          ) : (
            /* Mode Ajout Multiple */
            <div className="space-y-6">
              {multipleProducts.map((line, index) => {
                const prod = products.find(p => p._id === line.produit);
                return (
                  <div key={index} className="relative p-5 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-100 dark:border-slate-700 space-y-4 group transition-colors">
                    {multipleProducts.length > 1 && (
                      <button onClick={() => handleRemoveProductLine(index)} className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                      </button>
                    )}

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">Produit {index + 1}</label>
                        <button 
                          type="button"
                          onClick={() => {
                            setActiveScanLineIndex(index);
                            setShowScanner(true);
                          }}
                          className="text-[10px] flex items-center gap-1 px-2 py-1 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-lg border border-indigo-100 dark:border-indigo-800 hover:bg-indigo-100 transition-all font-bold"
                        >
                          <QrCodeIcon className="w-3 h-3" />
                          Scanner
                        </button>
                      </div>
                      <div className="relative">
                        <input
                          type="text"
                          value={productSearchTerms[index] || (products.find(p => p._id === line.produit)?.nom || '')}
                          onChange={(e) => {
                            setProductSearchTerms({ ...productSearchTerms, [index]: e.target.value });
                            if (!e.target.value) handleProductLineChange(index, 'produit', '');
                          }}
                          onFocus={() => !line.produit && setProductSearchTerms({ ...productSearchTerms, [index]: productSearchTerms[index] || '' })}
                          onBlur={() => setTimeout(() => {
                            const newTerms = { ...productSearchTerms };
                            delete newTerms[index];
                            setProductSearchTerms(newTerms);
                          }, 250)}
                          placeholder="Rechercher un produit..."
                          className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-sm font-bold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                        />
                        {productSearchTerms.hasOwnProperty(index) && !line.produit && (
                          <div className="absolute z-50 w-full mt-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl max-h-60 overflow-y-auto">
                            {getFilteredProducts(productSearchTerms[index]).map(p => (
                              <div
                                key={p._id}
                                onMouseDown={() => {
                                  handleProductLineChange(index, 'produit', p._id);
                                  setProductSearchTerms({ ...productSearchTerms, [index]: p.nom });
                                }}
                                className="px-4 py-3 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 cursor-pointer border-b border-slate-50 dark:border-slate-700 last:border-0 flex items-center gap-3 transition-colors"
                              >
                                <div className="h-8 w-8 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                                  {p.image ? <img src={getImageUrl(p.image)} className="h-full w-full object-cover" /> : <div className="h-full w-full bg-indigo-100" />}
                                </div>
                                <div className="min-w-0">
                                  <p className="text-sm font-bold truncate text-slate-800 dark:text-slate-200">{p.nom}</p>
                                  <p className="text-[10px] text-slate-500 uppercase">{p.marque?.nom}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Format (Lots)</label>
                        <select
                          value={line.lot_selectionne || ''}
                          onChange={(e) => handleProductLineChange(index, 'lot_selectionne', e.target.value)}
                          disabled={!prod?.lots?.length}
                          className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 transition-all"
                        >
                          <option value="">Unités simples</option>
                          {prod?.lots?.map(lot => (
                            <option key={lot._id} value={lot._id}>{lot.nom} (×{lot.quantite_unitaire})</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Quantité</label>
                        <input
                          type="number"
                          min="1"
                          value={line.quantite || ''}
                          onChange={(e) => handleProductLineChange(index, 'quantite', parseInt(e.target.value, 10) || 0)}
                          className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                          placeholder="Qté..."
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Prix Achat (DT)</label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={line.prix_unitaire || ''}
                          onChange={(e) => handleProductLineChange(index, 'prix_unitaire', e.target.value)}
                          className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                          placeholder="Prix..."
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
              <button
                type="button"
                onClick={handleAddProductLine}
                className="w-full py-3 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl text-slate-400 dark:text-slate-500 font-bold text-xs uppercase tracking-widest hover:border-indigo-400 hover:text-indigo-500 dark:hover:border-indigo-800 dark:hover:text-indigo-400 transition-all flex items-center justify-center gap-2"
              >
                <span>+</span> Ajouter un autre produit
              </button>
            </div>
          )}
        </form>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/20 flex justify-end gap-3 transition-colors">
          <button onClick={onClose} className="px-5 py-2 text-sm font-bold text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors">Annuler</button>
          <button
            onClick={handleSubmit}
            className="px-8 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-200 dark:shadow-none active:scale-95 transition-all"
          >
            {editingStock ? 'Mettre à jour' : 'Confirmer l\'ajout'}
          </button>
        </div>
      </div>
      
      <BarcodeScanner 
        isOpen={showScanner} 
        onClose={() => {
          setShowScanner(false);
          setActiveScanLineIndex(null);
        }} 
        onDetected={handleScanDetected} 
        title="Scanner le produit"
      />

      <style dangerouslySetInnerHTML={{ __html: `
        .custom-scrollbar::-webkit-scrollbar { width: 5px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 10px; }
        @keyframes slide-in-top { from { transform: translateY(-20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        .animate-slide-in-top { animation: slide-in-top 0.3s ease-out; }
      `}} />
    </div>,
    document.body
  );
};

export default StockModal;
