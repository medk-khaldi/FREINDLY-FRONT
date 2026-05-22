import React from 'react';
import { CubeIcon } from "@heroicons/react/24/solid";
import { getFormattedLivraisonCode, getFormattedVoyageCode, getFormattedCommandeCode } from "../../utils/codeUtils";
import { getImageUrl } from "../../utils/imageUtils";
import { calculateLivraisonTotal } from "../../utils/livraisonUtils";
import { calculateLivraisonFinancials } from "../../utils/financeUtils";
import { getClientInfo } from "../../utils/clientInfoUtils";


/**
 * Standardized component for displaying delivery details
 * Replaces inline detail logic in ResponsableDashboard and DeliveryReceiptModal
 */
const LivraisonDetailContent = ({ livraison }) => {
    if (!livraison) return null;

    // Determine if the entire livraison is in ECHEC status
    const isLivraisonEchec = livraison.statut === 'ECHEC';

    // Calculate delivery percentage (products delivered vs total)
    const totalProducts = livraison.lignesLivraison?.length || 0;
    const echecProducts = livraison.lignesLivraison?.filter(l => l.statut_produit === 'ECHEC').length || 0;
    const deliveredProducts = totalProducts - echecProducts;
    const deliveryPercentage = totalProducts > 0 ? Math.round((deliveredProducts / totalProducts) * 100) : 0;
    // Show percentage only if it's meaningful (not 0% or 100%)
    const showPercentage = totalProducts > 1 && deliveryPercentage > 0 && deliveryPercentage < 100;

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3 sm:gap-y-5 p-3 sm:p-5 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-100 dark:border-slate-700 transition-colors">
                <div className="space-y-1 col-span-1">
                    <p className="text-[9px] md:text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest pl-0.5">ID Livraison</p>
                    <p className="font-mono font-bold text-sm md:text-lg text-brand-600 dark:text-brand-400">{getFormattedLivraisonCode(livraison)}</p>
                </div>
                <div className="space-y-1 col-span-1">
                    <p className="text-[9px] md:text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest pl-0.5">Commande</p>
                    <p className="font-mono font-bold text-sm md:text-lg text-blue-600 dark:text-blue-400">{livraison.commande ? getFormattedCommandeCode(livraison.commande) : 'N/A'}</p>
                </div>
                <div className="space-y-1 sm:col-span-2">
                    {(() => {
                        const clientInfo = getClientInfo(livraison.commande);
                        return (
                            <>
                                <p className="text-[9px] md:text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest pl-0.5">{clientInfo.label}</p>
                                <div className="bg-white dark:bg-slate-800 p-3 rounded-xl border border-slate-100 dark:border-slate-700/50 shadow-sm transition-colors">
                                    <p className="font-bold text-slate-900 dark:text-slate-100 text-sm md:text-base leading-tight transition-colors">{clientInfo.nom}</p>
                                    <p className="text-[10px] md:text-[11px] text-slate-500 dark:text-slate-400 italic mt-0.5 transition-colors">{clientInfo.adresse}</p>
                                </div>
                            </>
                        );
                    })()}
                </div>
                <div className="space-y-1 col-span-1">
                    <p className="text-[9px] md:text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest pl-0.5">Voyage</p>
                    <p className="font-mono font-bold text-sm md:text-lg text-purple-600 dark:text-purple-400 truncate">
                        {livraison.voyage ? getFormattedVoyageCode(livraison.voyage) : <span className="text-slate-300 dark:text-slate-600 font-normal">Non assigné</span>}
                    </p>
                </div>
                <div className="space-y-1 col-span-1">
                    <p className="text-[9px] md:text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest pl-0.5">Chauffeur</p>
                    <p className="font-bold text-slate-900 dark:text-slate-100 text-sm md:text-base truncate">
                        {livraison.voyage?.chauffeur?.utilisateur?.username || <span className="text-slate-300 dark:text-slate-600 font-normal">Non assigné</span>}
                    </p>
                </div>
                <div className="space-y-1 col-span-1">
                    <p className="text-[9px] md:text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest pl-0.5">Camion</p>
                    <p className="font-bold text-slate-900 dark:text-slate-100 text-sm md:text-base truncate">
                        {(() => {
                            const camion = livraison.camion_assigne || livraison.voyage?.camion;
                            if (!camion) return <span className="text-slate-300 dark:text-slate-600 font-normal">Non assigné</span>;
                            return `${camion.immatriculation}`;
                        })()}
                    </p>
                </div>
                <div className="space-y-1 col-span-1">
                    <p className="text-[9px] md:text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest pl-0.5">Statut Livraison</p>
                    <div className="flex items-center gap-2">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-[9px] md:text-[10px] font-bold uppercase tracking-wider border shadow-sm ${
                            livraison.statut === 'LIVREE' ? 'bg-blue-600 dark:bg-blue-500 text-white border-blue-700 dark:border-blue-400' :
                            livraison.statut === 'EN_COURS' ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800/50' :
                            livraison.statut === 'ECHEC' ? 'bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400 border-red-200 dark:border-red-800/50' :
                            'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                        }`}>
                            {livraison.statut === 'ECHEC' ? 'ÉCHEC' : (livraison.statut || 'EN_ATTENTE')}
                        </span>
                        {/* Show delivery percentage badge only when meaningful */}
                        {showPercentage && (
                            <span className="inline-flex px-2 py-0.5 rounded-full text-[9px] md:text-[10px] font-bold bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/50">
                                {deliveryPercentage}% livré
                            </span>
                        )}
                    </div>
                </div>
                <div className="space-y-1 col-span-1">
                    <p className="text-[9px] md:text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest pl-0.5">Mode de Paiement</p>
                    <p className={`font-bold text-sm ${
                        livraison.commande?.mode_paiement === 'CARTE' 
                            ? 'text-purple-600 dark:text-purple-400' 
                            : 'text-slate-600 dark:text-slate-300'
                    }`}>
                        {livraison.commande?.mode_paiement === 'CARTE' ? '💳 Carte (Stripe)' : '💵 À la livraison'}
                    </p>
                </div>
            </div>

            {/* Raison d'échec si livraison en échec */}
            {isLivraisonEchec && livraison.raison_echec && (
                <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded-2xl">
                    <p className="text-[10px] font-bold text-red-500 dark:text-red-400 uppercase tracking-widest mb-1">Raison de l'échec</p>
                    <p className="text-sm font-semibold text-red-700 dark:text-red-300">{livraison.raison_echec}</p>
                </div>
            )}

            {/* ⚖️ NOUVEAU: Affichage du poids persistant */}
            {(livraison.poids_total !== undefined && livraison.poids_total !== null && livraison.poids_total > 0) && (
                <div className="flex items-center gap-3 p-4 bg-brand-50 dark:bg-brand-900/10 border border-brand-100 dark:border-brand-800/30 rounded-2xl transition-colors">
                    <div className="w-10 h-10 rounded-full bg-brand-100 dark:bg-brand-800/50 flex items-center justify-center text-brand-600 dark:text-brand-400">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
                        </svg>
                    </div>
                    <div>
                        <p className="text-[10px] font-bold text-brand-500 dark:text-brand-400 uppercase tracking-widest mb-0.5">Charge Totale de la Livraison</p>
                        <p className="text-xl font-black text-brand-700 dark:text-brand-300 font-display">
                            {parseFloat(livraison.poids_total).toFixed(2)} kg
                        </p>
                    </div>
                </div>
            )}

            {livraison.lignesLivraison && livraison.lignesLivraison.length > 0 && (
                <div className="space-y-3">
                    <h4 className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                        <span className="w-1.5 h-5 bg-brand-500 rounded-full"></span>
                        Articles à livrer
                    </h4>

                    {/* Desktop View: Table */}
                    <div className="hidden md:block border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden shadow-sm transition-colors">
                        <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
                            <thead className="bg-slate-50 dark:bg-slate-900/50">
                                <tr>
                                    <th className="px-5 py-3 text-left text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Désignation</th>
                                    <th className="px-5 py-3 text-left text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Quantité</th>
                                    <th className="px-5 py-3 text-right text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Prix Unitaire</th>
                                    <th className="px-5 py-3 text-right text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Sous-total</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-slate-800 divide-y divide-slate-200 dark:divide-slate-700 transition-colors">
                                {livraison.lignesLivraison.map((ligne, idx) => {
                                    const ligneCommande = livraison.commande?.lignesCommande?.find(lc => {
                                        const pId = lc.produit?._id || lc.produit;
                                        const lPId = ligne.produit?._id || ligne.produit;
                                        const produitMatch = pId.toString() === lPId.toString();
                                        
                                        if (ligne.lot) {
                                            const lotId = lc.lot?._id || lc.lot;
                                            const lLotId = ligne.lot?._id || ligne.lot;
                                            return produitMatch && lotId?.toString() === lLotId?.toString();
                                        }
                                        return produitMatch;
                                    });

                                    let quantiteAffichage = `${ligne.quantite} unités`;
                                    let produitNomAvecLot = ligne.produit?.nom || 'N/A';
                                    let quantitePourPrix = ligne.quantite;

                                    if (ligneCommande?.lot) {
                                        produitNomAvecLot = `${ligne.produit?.nom || 'N/A'} (${ligneCommande.lot.nom})`;
                                        const quantiteParLot = ligneCommande.lot.quantite_unitaire || 1;
                                        const lotsLivres = Math.floor(ligne.quantite / quantiteParLot);
                                        const unitesRestantes = ligne.quantite % quantiteParLot;
                                        
                                        // ✅ CORRECTION: Le prix est par unité, donc on garde la quantité totale (ligne.quantite)
                                        // On ne divise plus par quantiteParLot pour le calcul financier
                                        quantitePourPrix = ligne.quantite;

                                        if (lotsLivres > 0 && unitesRestantes > 0) {
                                            quantiteAffichage = `${lotsLivres} ${ligneCommande.lot.nom} (×${quantiteParLot}) + ${unitesRestantes} unités`;
                                        } else if (lotsLivres > 0) {
                                            quantiteAffichage = `${lotsLivres} ${ligneCommande.lot.nom} (×${quantiteParLot})`;
                                        } else {
                                            quantiteAffichage = `${unitesRestantes} unités`;
                                        }
                                    }

                                    const pu = ligneCommande?.prix_unitaire || ligne.produit?.prix_unitaire || ligne.produit?.prix_reference || 0;
                                    const puOriginal = ligne.prix_unitaire_original || (ligne.produit?.prix_reference && ligne.produit.prix_reference > pu ? ligne.produit.prix_reference : null);
                                    const sousTotal = quantitePourPrix * pu;
                                    // A product is in ECHEC if it was individually marked OR the entire livraison is ECHEC
                                    const isEchec = ligne.statut_produit === 'ECHEC' || isLivraisonEchec;
                                    
                                    return (
                                        <tr key={idx} className={`hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors ${isEchec ? 'opacity-60' : ''}`}>
                                            <td className="px-5 py-3.5">
                                                <div className="flex items-center gap-3">
                                                    <div className={`w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-700 flex-shrink-0 overflow-hidden border border-slate-200 dark:border-slate-600 ${isEchec ? 'grayscale' : ''}`}>
                                                        {ligne.produit?.image ? (
                                                            <img src={getImageUrl(ligne.produit.image)} alt={ligne.produit.nom} className="w-full h-full object-cover" />
                                                        ) : (
                                                            <div className="w-full h-full flex items-center justify-center text-slate-400">
                                                                <CubeIcon className="w-5 h-5" />
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="flex flex-col">
                                                        <span className={`text-sm font-bold ${isEchec ? 'text-slate-400 dark:text-slate-500 line-through italic' : 'text-slate-900 dark:text-slate-100 italic'}`}>
                                                            {isEchec && <span className="text-red-500 mr-2 not-italic font-black no-underline">[ÉCHEC]</span>}
                                                            {produitNomAvecLot}
                                                        </span>
                                                        {ligneCommande?.lot && (
                                                            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">{ligneCommande.lot.nom}</span>
                                                        )}
                                                        {/* Show individual product echec reason */}
                                                        {ligne.statut_produit === 'ECHEC' && ligne.raison_echec && (
                                                            <span className="text-[10px] text-red-400 dark:text-red-500 mt-0.5 italic">{ligne.raison_echec}</span>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>
                                            <td className={`px-5 py-3.5 text-sm font-medium ${isEchec ? 'text-slate-400 dark:text-slate-500 line-through' : 'text-slate-600 dark:text-slate-400'}`}>{quantiteAffichage}</td>
                                            <td className="px-5 py-3.5 text-sm font-medium text-right overflow-hidden flex flex-col items-end">
                                                {puOriginal && puOriginal > pu && (
                                                    <span className="text-[10px] text-slate-400 dark:text-slate-500 line-through font-bold mb-0.5">
                                                        {puOriginal.toFixed(2)} DT
                                                    </span>
                                                )}
                                                <span className={`${isEchec ? 'text-slate-400 dark:text-slate-500 line-through' : 'text-slate-600 dark:text-slate-400'}`}>
                                                    {pu.toFixed(2)} DT
                                                </span>
                                            </td>
                                            <td className={`px-5 py-3.5 text-sm font-bold text-right ${isEchec ? 'text-red-400 dark:text-red-500' : 'text-slate-900 dark:text-slate-100'}`}>
                                                {isEchec ? '0.00' : sousTotal.toFixed(2)} DT
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    {/* Mobile View: Cards */}
                    <div className="md:hidden space-y-3">
                        {livraison.lignesLivraison.map((ligne, idx) => {
                            const ligneCommande = livraison.commande?.lignesCommande?.find(lc => {
                                const pId = lc.produit?._id || lc.produit;
                                const lPId = ligne.produit?._id || ligne.produit;
                                const produitMatch = pId.toString() === lPId.toString();
                                if (ligne.lot) {
                                    const lotId = lc.lot?._id || lc.lot;
                                    const lLotId = ligne.lot?._id || ligne.lot;
                                    return produitMatch && lotId?.toString() === lLotId?.toString();
                                }
                                return produitMatch;
                            });

                            let quantiteAffichage = `${ligne.quantite} u`;
                            let quantitePourPrix = ligne.quantite;
                            if (ligneCommande?.lot) {
                                const quantiteParLot = ligneCommande.lot.quantite_unitaire || 1;
                                const lotsLivres = Math.floor(ligne.quantite / quantiteParLot);
                                const unitesRestantes = ligne.quantite % quantiteParLot;
                                
                                // ✅ CORRECTION Mobile: Garder la quantité totale pour le prix
                                quantitePourPrix = ligne.quantite;

                                if (lotsLivres > 0 && unitesRestantes > 0) {
                                    quantiteAffichage = `${lotsLivres} ${ligneCommande.lot.nom} + ${unitesRestantes} u`;
                                } else if (lotsLivres > 0) {
                                    quantiteAffichage = `${lotsLivres} ${ligneCommande.lot.nom}`;
                                }
                            }

                            const pu = ligneCommande?.prix_unitaire || ligne.produit?.prix_unitaire || ligne.produit?.prix_reference || 0;
                            const puOriginal = ligne.prix_unitaire_original || (ligne.produit?.prix_reference && ligne.produit.prix_reference > pu ? ligne.produit.prix_reference : null);
                            const isEchec = ligne.statut_produit === 'ECHEC' || isLivraisonEchec;
                            const sousTotal = quantitePourPrix * pu;

                            return (
                                <div key={idx} className={`bg-white dark:bg-slate-800 p-3 sm:p-4 rounded-2xl border ${isEchec ? 'border-red-200 dark:border-red-800/50 bg-red-50/30 dark:bg-red-900/10' : 'border-slate-100 dark:border-slate-700'} shadow-sm flex items-center justify-between gap-2 sm:gap-3 ${isEchec ? 'opacity-70' : ''}`}>
                                    <div className="flex items-center gap-3 overflow-hidden">
                                        <div className={`w-12 h-12 rounded-xl bg-slate-50 dark:bg-slate-900 flex-shrink-0 overflow-hidden border border-slate-100 dark:border-slate-800 ${isEchec ? 'grayscale' : ''}`}>
                                            {ligne.produit?.image ? (
                                                <img src={getImageUrl(ligne.produit.image)} alt={ligne.produit.nom} className="w-full h-full object-cover" />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-slate-300">
                                                    <CubeIcon className="w-6 h-6" />
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex flex-col min-w-0">
                                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-0.5">Article</span>
                                            <h5 className={`font-bold text-sm truncate ${isEchec ? 'text-slate-400 dark:text-slate-500 line-through' : 'text-slate-900 dark:text-slate-100 italic'}`}>
                                                {isEchec && <span className="text-red-500 mr-1 not-italic font-black">[ÉCHEC]</span>}
                                                {ligne.produit?.nom || 'N/A'}
                                            </h5>
                                            <div className="mt-1 flex items-center gap-2">
                                                <span className={`px-2 py-0.5 text-[10px] font-bold rounded-lg whitespace-nowrap ${isEchec ? 'bg-red-50 dark:bg-red-900/30 text-red-500 dark:text-red-400 line-through' : 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400'}`}>
                                                    {quantiteAffichage}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="text-right whitespace-nowrap">
                                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">
                                            {isEchec ? 'Sous-total' : 'Prix U.'}
                                        </span>
                                        <div className="flex flex-col items-end">
                                            {puOriginal && puOriginal > pu && (
                                                <span className="text-[9px] text-slate-400 line-through">
                                                    à {puOriginal.toFixed(2)} DT
                                                </span>
                                            )}
                                            <span className={`font-black text-base ${isEchec ? 'text-red-400 dark:text-red-500' : 'text-brand-600 dark:text-brand-400'}`}>
                                                {isEchec ? '0.00' : sousTotal.toFixed(2)}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Financial Breakdown Section */}
                    <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
                        {(() => {
                            const financial = calculateLivraisonFinancials(livraison);
                            const cmd = livraison.commande;
                            const isMarketplace = !!cmd?.client;
                            
                            if (!isMarketplace) return null;

                            return (
                                <>
                                    <div className="flex justify-between items-center text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest px-1">
                                        <span>Sous-total (Hors remise)</span>
                                        <span>{financial.subtotalHorsRemise.toFixed(3)} DT</span>
                                    </div>

                                    {financial.economies > 0 && (
                                        <div className="flex justify-between items-center text-[10px] font-black text-emerald-500 uppercase tracking-widest px-1">
                                            <span>ÉCONOMIES RÉALISÉES</span>
                                            <span>-{financial.economies.toFixed(3)} DT</span>
                                        </div>
                                    )}

                                    <div className="flex justify-between items-center text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest px-1">
                                        <span>Frais de Livraison</span>
                                        <span>{isLivraisonEchec ? '0.000 DT' : (financial.frais === 0 ? 'OFFERTS' : financial.frais.toFixed(3) + ' DT')}</span>
                                    </div>
                                </>
                            );
                        })()}

                        <div className={`p-4 rounded-2xl border flex justify-between items-center transition-all ${
                            isLivraisonEchec 
                                ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800/50 shadow-sm shadow-red-500/10' 
                                : 'bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700 shadow-soft'
                        }`}>
                            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">Total de livraison :</span>
                            <span className={`text-lg md:text-xl font-black ${isLivraisonEchec ? 'text-red-500 dark:text-red-400' : 'text-brand-600 dark:text-brand-400'}`}>
                                {calculateLivraisonTotal(livraison).toFixed(3)} DT
                            </span>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default LivraisonDetailContent;
