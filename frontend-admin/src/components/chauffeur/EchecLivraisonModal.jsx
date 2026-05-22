import { useState } from "react";
import { createPortal } from "react-dom";

export default function EchecLivraisonModal({ 
    isOpen, 
    onClose, 
    onConfirm, 
    livraison,
    product, // Nouveau: produit spécifique (optionnel)
    isProductSpecific = false // Nouveau: indique si c'est pour un produit spécifique
}) {
    const [selectedReason, setSelectedReason] = useState("");
    const [customReason, setCustomReason] = useState("");

    const predefinedReasons = isProductSpecific ? [
        "Produit endommagé",
        "Produit périmé", 
        "Produit manquant",
        "Mauvaise qualité",
        "Client refuse ce produit",
        "Quantité incorrecte",
        "Autre"
    ] : [
        "Client absent",
        "Adresse incorrecte", 
        "Refus de commande",
        "Accès impossible",
        "Produit périmé",
        "Produit endommagé",
        "Autre"
    ];

    const handleConfirm = () => {
        const reason = selectedReason === "Autre" ? customReason : selectedReason;
        if (!reason.trim()) return;
        
        onConfirm(reason);
        handleClose();
    };

    const handleClose = () => {
        setSelectedReason("");
        setCustomReason("");
        onClose();
    };

    if (!isOpen) return null;

    return createPortal(
        <div className="fixed inset-0 z-[9999] overflow-y-auto">
            <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
                {/* Overlay */}
                <div 
                    className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm transition-opacity"
                    onClick={handleClose}
                ></div>

                {/* Modal */}
                <div className="relative inline-block align-bottom bg-white dark:bg-slate-900 dark:text-white rounded-2xl px-6 pt-6 pb-4 text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
                    {/* Bouton de fermeture (X) */}
                    <button
                        onClick={handleClose}
                        className="absolute top-4 right-4 text-gray-400 hover:text-gray-500 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg p-1 transition-all"
                        aria-label="Fermer"
                    >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>

                    <div>
                        {/* Header */}
                        <div className="flex items-center mb-6">
                            <div className="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-red-100 dark:bg-red-900/30">
                                <svg className="h-6 w-6 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                </svg>
                            </div>
                        </div>

                        <div className="text-center mb-6">
                            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
                                {isProductSpecific ? "Problème avec un produit" : "Échec de livraison"}
                            </h3>
                            <p className="text-sm text-gray-500 dark:text-slate-400">
                                {isProductSpecific 
                                     ? "Veuillez indiquer le problème avec ce produit spécifique"
                                     : "Veuillez indiquer la raison de l'échec de cette livraison"
                                 }
                            </p>
                            {livraison && (
                                <div className="mt-3 p-3 bg-gray-50 dark:bg-slate-800 rounded-lg">
                                    <p className="text-sm font-semibold text-gray-900 dark:text-white">
                                        {livraison.commande?.pointDeVente?.nom || 'Client'}
                                    </p>
                                    <p className="text-xs text-gray-500 dark:text-slate-400">
                                        {livraison.commande?.pointDeVente?.adresse}
                                    </p>
                                    {isProductSpecific && product && (
                                        <div className="mt-2 pt-2 border-t border-gray-200 dark:border-slate-700">
                                            <p className="text-sm font-medium text-orange-700">
                                                📦 Produit concerné: {product.nom}
                                            </p>
                                            {product.lot?.quantite_unitaire && (
                                                <p className="text-xs text-orange-600 dark:text-orange-400">
                                                    Quantité: {product.quantite_lots || product.quantite} (X{product.lot.quantite_unitaire})
                                                </p>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Reasons */}
                        <div className="space-y-3 mb-6">
                            {predefinedReasons.map((reason) => (
                                <label key={reason} className="flex items-center">
                                    <input
                                        type="radio"
                                        name="reason"
                                        value={reason}
                                        checked={selectedReason === reason}
                                        onChange={(e) => setSelectedReason(e.target.value)}
                                        className="h-4 w-4 text-red-600 focus:ring-red-500 border-gray-300"
                                    />
                                    <span className="ml-3 text-sm text-gray-700 dark:text-slate-300">{reason}</span>
                                </label>
                            ))}
                        </div>

                        {/* Custom reason input */}
                        {selectedReason === "Autre" && (
                            <div className="mb-6">
                                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                                    Précisez la raison :
                                </label>
                                <textarea
                                    value={customReason}
                                    onChange={(e) => setCustomReason(e.target.value)}
                                    placeholder="Décrivez la raison de l'échec..."
                                    className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 resize-none"
                                    rows={3}
                                />
                            </div>
                        )}
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3 pt-4">
                        <button
                            type="button"
                            onClick={handleClose}
                            className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 dark:text-white bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 transition-colors"
                        >
                            Annuler
                        </button>
                        <button
                            type="button"
                            onClick={handleConfirm}
                            disabled={!selectedReason || (selectedReason === "Autre" && !customReason.trim())}
                            className="flex-1 px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-lg hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            {isProductSpecific ? "Signaler le problème" : "Confirmer l'échec"}
                        </button>
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
}