import React, { useState } from 'react';
import Modal from '../common/Modal';
import { remettreRetourEnStock } from '../../services/retourService';

const RemiseStockModal = ({ isOpen, onClose, retour, onSuccess }) => {
  const [quantite, setQuantite] = useState('');
  const [commentaire, setCommentaire] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [saisieEnLots, setSaisieEnLots] = useState(false);

  const quantiteRestante = retour ? retour.quantite - (retour.quantite_remise_stock || 0) : 0;
  const lot = retour?.ligneCommande?.lot;
  const quantiteUnitaireLot = lot?.quantite_unitaire || 1;

  // Calcul de la quantité réelle en unités à envoyer au backend
  const getQuantiteEnUnites = () => {
    if (!quantite) return 0;
    if (saisieEnLots && lot) {
      return parseInt(quantite) * quantiteUnitaireLot;
    }
    return parseInt(quantite);
  };

  // Max en lots
  const maxLots = lot ? Math.floor(quantiteRestante / quantiteUnitaireLot) : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const quantiteUnites = getQuantiteEnUnites();

    if (!quantiteUnites || quantiteUnites <= 0) {
      setError('Veuillez saisir une quantité valide');
      return;
    }
    
    if (quantiteUnites > quantiteRestante) {
      setError(`Quantité trop élevée. Maximum disponible: ${quantiteRestante} unités`);
      return;
    }

    setLoading(true);
    setError('');

    try {
      await remettreRetourEnStock(retour._id, quantiteUnites, commentaire);
      onSuccess();
      handleClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de la remise en stock');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setQuantite('');
    setCommentaire('');
    setError('');
    setSaisieEnLots(false);
    onClose();
  };

  const handleQuantiteMax = () => {
    if (saisieEnLots && lot) {
      setQuantite(maxLots.toString());
    } else {
      setQuantite(quantiteRestante.toString());
    }
  };

  const handleToggleSaisie = (enLots) => {
    setSaisieEnLots(enLots);
    setQuantite('');
    setError('');
  };

  if (!retour) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={`Remise en Stock - ${retour.id_formate}`}
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Informations du retour */}
        <div className="bg-gray-50 dark:bg-slate-900/40 border border-gray-100 dark:border-slate-700 rounded-lg p-4 transition-colors">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-600 dark:text-slate-400">Produit:</span>
              <span className="ml-2 font-bold text-gray-900 dark:text-slate-100">
                {retour.ligneCommande?.produit?.nom || 'N/A'}
              </span>
            </div>
            <div>
              <span className="text-gray-600 dark:text-slate-400">Quantité retournée:</span>
              <span className="ml-2 font-bold text-gray-900 dark:text-slate-100">
                {retour.quantite} unités
              </span>
            </div>
            <div>
              <span className="text-gray-600 dark:text-slate-400">Déjà remis en stock:</span>
              <span className="ml-2 font-bold text-blue-600 dark:text-blue-400">
                {retour.quantite_remise_stock || 0} unités
              </span>
            </div>
            <div>
              <span className="text-gray-600 dark:text-slate-400">Restant disponible:</span>
              <span className="ml-2 font-bold text-green-600 dark:text-green-400">
                {quantiteRestante} unités
              </span>
            </div>
            {lot && (
              <div className="col-span-2">
                <span className="text-gray-600 dark:text-slate-400">Lot:</span>
                <span className="ml-2 font-bold text-gray-900 dark:text-slate-100">
                  {lot.nom} ({quantiteUnitaireLot} unités/lot)
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Formulaire de remise en stock */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2 uppercase tracking-wider">
              Quantité à remettre en stock *
            </label>

            {/* Toggle lots/unités si lot disponible */}
            {lot && (
              <div className="flex gap-2 mb-3">
                <button
                  type="button"
                  onClick={() => handleToggleSaisie(false)}
                  className={`flex-1 px-3 py-2 text-sm font-bold rounded-lg border transition-all ${
                    !saisieEnLots
                      ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/20'
                      : 'bg-white dark:bg-slate-700 border-gray-300 dark:border-slate-600 text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-600'
                  }`}
                >
                  Par unités
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleSaisie(true)}
                  className={`flex-1 px-3 py-2 text-sm font-bold rounded-lg border transition-all ${
                    saisieEnLots
                      ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/20'
                      : 'bg-white dark:bg-slate-700 border-gray-300 dark:border-slate-600 text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-600'
                  }`}
                >
                  Par lots ({lot.nom})
                </button>
              </div>
            )}

            {/* Info conversion */}
            {saisieEnLots && lot && quantite && (
              <div className="mb-2 text-xs text-gray-600 dark:text-slate-400 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800/50 rounded p-2 flex items-start gap-2 italic">
                <svg className="w-4 h-4 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div>
                  {quantite} lot{parseInt(quantite) > 1 ? 's' : ''} × {quantiteUnitaireLot} unités = <span className="font-bold text-blue-700 dark:text-blue-300">{getQuantiteEnUnites()} unités</span> à remettre en stock
                </div>
              </div>
            )}

            <div className="flex gap-2">
              <input
                type="number"
                value={quantite}
                onChange={(e) => setQuantite(e.target.value)}
                min="1"
                max={saisieEnLots ? maxLots : quantiteRestante}
                className="flex-1 px-3 py-2 border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors font-bold"
                placeholder={saisieEnLots ? `Nombre de lots` : `Quantité en unités`}
                required
              />
              <button
                type="button"
                onClick={handleQuantiteMax}
                className="px-3 py-2 bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-slate-200 rounded-lg hover:bg-gray-200 dark:hover:bg-slate-600 transition-colors text-sm font-bold border border-transparent dark:border-slate-600"
              >
                Max ({saisieEnLots ? maxLots : quantiteRestante})
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2 uppercase tracking-wider">
              Commentaire (optionnel)
            </label>
            <textarea
              value={commentaire}
              onChange={(e) => setCommentaire(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
              placeholder="Commentaire sur la remise en stock..."
            />
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3">
            <p className="text-red-600 text-sm">{error}</p>
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-slate-700">
          <button
            type="button"
            onClick={handleClose}
            className="px-6 py-2 text-gray-700 dark:text-slate-200 bg-gray-100 dark:bg-slate-700 hover:bg-gray-200 dark:hover:bg-slate-600 rounded-lg transition-colors font-bold"
            disabled={loading}
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={loading || !quantite || quantite <= 0}
            className="px-6 py-2 bg-green-600 dark:bg-green-600 text-white rounded-lg hover:bg-green-700 dark:hover:bg-green-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-bold flex items-center gap-2 shadow-lg shadow-green-500/20"
          >
            {loading && (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            )}
            {loading ? 'Remise en cours...' : 'Remettre en Stock'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default RemiseStockModal;