import React, { useState } from 'react';
import { 
    MapPinIcon, 
    PhoneIcon, 
    CheckCircleIcon, 
    ExclamationTriangleIcon,
    XCircleIcon,
    CubeIcon,
    DocumentTextIcon,
    ChevronDownIcon,
    ChevronUpIcon
} from '@heroicons/react/24/outline';
import { getFormattedLivraisonCode } from '../../utils/codeUtils';
import { getImageUrl } from '../../utils/imageUtils';
import { getClientInfo } from '../../utils/clientInfoUtils';

export default function CurrentDeliveryFocus({
    livraisons = [],
    onNavigate,
    onCall,
    onChangeStatus,
    onOpenEchecModal,
    onOpenProductEchecModal,
    isCompleted = false
}) {
    // État pour contrôler l'affichage des produits (pourrait être par livraison ID à l'avenir)
    const [showAllProducts, setShowAllProducts] = useState({});
    const PRODUCTS_LIMIT = 3;

    if (!livraisons || livraisons.length === 0) return null;

    // Utiliser la première livraison pour les infos du Point de Vente (communes)
    const firstLivraison = livraisons[0];
    const cmd = firstLivraison.commande;
    const clientInfo = getClientInfo(cmd);

    const clientName = clientInfo.nom;
    const address = clientInfo.adresse;
    const contactPhone = clientInfo.telephone;

    const notes = cmd?.notes || '';

    const isEnCours = livraisons.some(l => l.statut === 'EN_COURS');

    // Fonction pour basculer l'affichage des produits d'une livraison spécifique
    const toggleProducts = (livId) => {
        setShowAllProducts(prev => ({
            ...prev,
            [livId]: !prev[livId]
        }));
    };

    return (
        <>
        <div className={`overflow-hidden rounded-2xl shadow-lg border-2 ${isEnCours ? 'border-blue-400 bg-white dark:bg-slate-900' : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900'} dark:text-white transition-all duration-300`}>
            
            {/* Header Client Actuel (Commun à toutes les livraisons du stop) */}
            <div className={`p-4 sm:p-6 ${isEnCours ? 'bg-gradient-to-br from-blue-50 to-white dark:from-blue-900/20 dark:to-slate-900' : 'bg-slate-100 dark:bg-slate-800'} border-b border-slate-200 dark:border-slate-700`}>
                <div className="flex justify-between items-start mb-4">
                    <div>
                        <div className="flex items-center gap-2 mb-3">
                            <span className={`inline-flex items-center px-2 py-0.5 sm:px-3 sm:py-1 rounded-sm text-[9px] sm:text-[10px] font-black tracking-widest uppercase ${isEnCours ? 'bg-blue-600 text-white shadow-sm' : 'bg-slate-300 text-slate-800'}`}>
                                {isEnCours ? '📍 ARRÊT EN COURS' : 'PROCHAIN ARRÊT'}
                            </span>
                            {livraisons.length > 1 && (
                                <span className="inline-flex items-center px-2 py-0.5 sm:px-3 sm:py-1 rounded-sm text-[9px] sm:text-[10px] font-black tracking-widest uppercase bg-orange-500 text-white shadow-sm">
                                    {livraisons.length} LIVRAISONS À CET ARRÊT
                                </span>
                            )}
                        </div>
                        <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 dark:text-white leading-tight">
                            {clientName}
                        </h2>
                        <p className="text-base sm:text-lg text-slate-700 dark:text-slate-300 mt-2 font-medium flex items-center">
                            <MapPinIcon className="w-5 h-5 sm:w-6 sm:h-6 mr-2 text-slate-500 dark:text-slate-400 flex-shrink-0" />
                            {address}
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3 mt-4">
                    <button
                        onClick={() => onNavigate(clientInfo)}
                        className="py-3 sm:py-4 bg-slate-800 hover:bg-slate-900 text-white rounded-xl font-bold text-sm sm:text-lg flex justify-center items-center shadow-md transition-transform active:scale-95"

                    >
                        <MapPinIcon className="w-5 h-5 sm:w-6 sm:h-6 mr-2" />
                        NAVIGUER
                    </button>
                    {contactPhone ? (
                        <button
                            onClick={() => onCall(contactPhone)}
                            className="py-3 sm:py-4 bg-white dark:bg-slate-800 border-2 border-slate-300 dark:border-slate-600 hover:border-slate-400 text-slate-800 dark:text-white rounded-xl font-bold text-sm sm:text-lg flex justify-center items-center shadow-md transition-transform active:scale-95"
                        >
                            <PhoneIcon className="w-5 h-5 sm:w-6 sm:h-6 mr-2 text-slate-600 dark:text-slate-400" />
                            APPELER
                        </button>
                    ) : (
                        <div className="py-4 bg-slate-100 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 text-slate-400 rounded-xl font-bold text-lg flex justify-center items-center opacity-50">
                            Pas de Tél
                        </div>
                    )}
                </div>
            </div>

            {/* Liste des Livraisons pour ce Point de Vente */}
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {livraisons.map((livraison, deliveryIdx) => {
                    const isLivraisonEnCours = livraison.statut === 'EN_COURS';
                    
                    // Extraire les produits et calculer le total
                    let orderItems = [];
                    const lines = (livraison.lignesLivraison && livraison.lignesLivraison.length > 0) 
                        ? livraison.lignesLivraison 
                        : (livraison.commande?.lignesCommande || []);

                    orderItems = lines.map(ligne => {
                        // Trouver le prix unitaire dans la commande si non présent dans la ligne de livraison
                        let prix_unitaire = ligne.prix_unitaire;
                        if (prix_unitaire === undefined && livraison.commande?.lignesCommande) {
                            const matchingCmdLine = livraison.commande.lignesCommande.find(lc => 
                                lc.produit?._id?.toString() === (ligne.produit?._id || ligne.produit)?.toString()
                            );
                            prix_unitaire = matchingCmdLine?.prix_unitaire || 0;
                        }

                        const isEchec = ligne.statut_produit === 'ECHEC';
                        
                        return {
                            ...ligne,
                            prix_unitaire,
                            nom: ligne.produit?.nom || 'Produit inconnu',
                            image: ligne.produit?.image,
                            unite: ligne.lot?.nom ? `${ligne.lot.nom}${ligne.lot.quantite_unitaire ? ` (${ligne.lot.quantite_unitaire})` : ''}` : 'unités'
                        };
                    });


                    return (
                        <div key={livraison._id} className={`p-4 sm:p-6 ${isLivraisonEnCours ? 'bg-blue-50/30 dark:bg-blue-900/10' : ''}`}>
                            {/* Header de la Livraison Spécifique */}
                            <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100 dark:border-slate-800">
                                <div className="flex items-center gap-2">
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-xs ${isLivraisonEnCours ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-600'}`}>
                                        {deliveryIdx + 1}
                                    </div>
                                    <h3 className="font-bold text-slate-800 dark:text-white uppercase tracking-widest text-sm flex items-center">
                                        <DocumentTextIcon className="w-5 h-5 mr-2 text-slate-500 dark:text-slate-400" />
                                        Détails Livraison
                                    </h3>
                                </div>
                                <div className="flex items-center gap-2">
                                    {(livraison.commande?.mode_paiement === 'CARTE' || livraison.commande?.mode_paiement === 'CARTE_STRIPE' || livraison.commande?.mode_paiement === 'stripe') && (
                                        <span className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 px-2.5 py-1 rounded-lg text-xs font-black tracking-tight flex items-center gap-1 shadow-sm">
                                            <span>💳 Déjà Payé (Carte)</span>
                                        </span>
                                    )}
                                    <span className="font-mono bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-100 px-2 py-1 sm:px-3 sm:py-1.5 rounded-lg text-xs sm:text-sm font-bold shadow-sm">
                                        {getFormattedLivraisonCode(livraison)}
                                    </span>
                                </div>
                            </div>

                            {/* Liste des Produits de cette livraison */}
                            <div className="mb-6">
                                <h4 className="text-xs font-black text-slate-500 dark:text-slate-400 mb-4 flex items-center uppercase tracking-wider">
                                    <CubeIcon className="w-4 h-4 mr-2 text-orange-500 dark:text-orange-400" />
                                    Produits à livrer ({orderItems.length})
                                </h4>
                                
                                <div className="space-y-3">
                                    {(showAllProducts[livraison._id] ? orderItems : orderItems.slice(0, PRODUCTS_LIMIT)).map((item, index) => {
                                        const quantiteAffichee = item.lot && item.quantite_lots ? item.quantite_lots : item.quantite;
                                        
                                        return (
                                            <div key={index} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3 sm:p-4 shadow-sm hover:shadow-md transition-all">
                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-center gap-3 flex-1 min-w-0">
                                                        <div className="w-12 h-12 rounded-xl overflow-hidden shadow-sm border border-slate-200">
                                                            {item.image ? (
                                                                <img 
                                                                    src={getImageUrl(item.image)}
                                                                    alt={item.nom}
                                                                    className="w-full h-full object-cover"
                                                                />
                                                            ) : (
                                                                <div className="w-full h-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
                                                                    <CubeIcon className="w-6 h-6 text-white" />
                                                                </div>
                                                            )}
                                                        </div>
                                                        <div className={`flex-1 min-w-0 ${item.statut_produit === 'ECHEC' ? 'opacity-50 grayscale line-through decoration-red-500 decoration-2' : ''}`}>
                                                            <h5 className={`font-bold text-sm sm:text-base flex items-center min-w-0 ${item.statut_produit === 'ECHEC' ? 'text-red-600' : 'text-slate-900 dark:text-white'}`} title={`${quantiteAffichee} ${item.nom}`}>
                                                                <span className="truncate flex-1 min-w-0">{quantiteAffichee} {item.nom}</span>
                                                                {item.lot && item.lot.quantite_unitaire && (
                                                                    <span className="text-slate-600 dark:text-slate-400 ml-1 flex-shrink-0">(X{item.lot.quantite_unitaire})</span>
                                                                )}
                                                                {item.statut_produit === 'ECHEC' && <span className="ml-2 text-[10px] font-black bg-red-100 text-red-600 px-1.5 py-0.5 rounded flex-shrink-0">[ÉCHEC]</span>}
                                                            </h5>

                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-2 ml-4 flex-shrink-0">
                                                        <button
                                                            onClick={() => onOpenProductEchecModal && onOpenProductEchecModal(livraison, item, index)}
                                                            className="p-2 text-orange-600 hover:text-orange-700 hover:bg-orange-50 dark:hover:bg-orange-900/30 rounded-lg transition-colors"
                                                            disabled={item.statut_produit === 'ECHEC' || item.statut_produit === 'LIVRE'}
                                                        >
                                                            <ExclamationTriangleIcon className="w-5 h-5" />
                                                        </button>
                                                        {item.statut_produit === 'ECHEC' ? (
                                                            <span className="text-[10px] font-black text-red-600 uppercase">Échec</span>
                                                        ) : item.statut_produit === 'LIVRE' ? (
                                                            <span className="text-[10px] font-black text-blue-600 uppercase">Livré</span>
                                                        ) : null}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}

                                    {orderItems.length > PRODUCTS_LIMIT && (
                                        <button
                                            onClick={() => toggleProducts(livraison._id)}
                                            className="w-full py-2 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-600 dark:text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors"
                                        >
                                            {showAllProducts[livraison._id] ? (
                                                <><ChevronUpIcon className="w-4 h-4" /> Voir moins</>
                                            ) : (
                                                <><ChevronDownIcon className="w-4 h-4" /> Voir {orderItems.length - PRODUCTS_LIMIT} de plus</>
                                            )}
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* Actions pour CETTE livraison */}
                            <div className="space-y-3">
                                {!isLivraisonEnCours ? (
                                    <button
                                        onClick={() => onChangeStatus(livraison._id, 'EN_COURS')}
                                        className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-black text-sm shadow-md transition-all active:scale-95 flex justify-center items-center"
                                    >
                                        COMMENCER CETTE LIVRAISON
                                    </button>
                                ) : (
                                    <div className="space-y-3">
                                        <button
                                            onClick={() => onChangeStatus(livraison._id, 'LIVREE')}
                                            className="w-full py-4 sm:py-5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-black text-lg sm:text-xl shadow-lg transition-all active:scale-95 flex justify-center items-center gap-2 sm:gap-3"
                                        >
                                            <CheckCircleIcon className="w-6 h-6 sm:w-8 sm:h-8" />
                                            VALIDER LA LIVRAISON
                                        </button>
                                        <button
                                            onClick={() => onOpenEchecModal(livraison)}
                                            className="w-full py-3 bg-white dark:bg-slate-800 border-2 border-red-100 dark:border-red-900/30 text-red-600 rounded-xl font-bold text-sm flex justify-center items-center hover:bg-red-50 dark:hover:bg-red-900/10 transition-colors"
                                        >
                                            <XCircleIcon className="w-5 h-5 mr-2" />
                                            ÉCHEC COMPLET
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            {notes && (
                <div className="p-4 sm:p-6 bg-amber-50 dark:bg-amber-900/30 border-t border-amber-100 dark:border-amber-800">
                    <p className="text-[10px] font-black text-amber-800 dark:text-amber-400 uppercase tracking-widest mb-2">📝 Notes chauffeur :</p>
                    <p className="text-slate-800 dark:text-white font-medium text-sm leading-relaxed">{notes}</p>
                </div>
            )}
        </div>

    </>
    );
}


