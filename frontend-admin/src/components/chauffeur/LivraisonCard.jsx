import { formatIdBadge } from "../../utils/idFormatter";
import { MapIcon, PhoneIcon, PlayIcon, CheckCircleIcon, XCircleIcon } from "@heroicons/react/24/outline";
import { getClientInfo } from "../../utils/clientInfoUtils";


export default function LivraisonCard({ 
    livraison, 
    index, 
    onNavigate, 
    onCall, 
    onChangeStatus,
    onOpenEchecModal
}) {
    const cmd = livraison.commande;
    const clientInfo = getClientInfo(cmd);

    const clientName = clientInfo.nom;
    const address = clientInfo.adresse;
    const contactPhone = clientInfo.telephone;
    const clientLabel = clientInfo.label;


    return (
        <div className={`border-2 rounded-xl p-4 transition-all hover:shadow-md ${
            livraison.statut === 'LIVREE' ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800' :
            livraison.statut === 'EN_COURS' ? 'bg-brand-50 dark:bg-brand-900/20 border-brand-300 dark:border-brand-700' :
            livraison.statut === 'ECHEC' ? 'bg-red-50 dark:bg-red-900/20 border-red-300 dark:border-red-700' :
            'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-brand-300'
        }`}>
            <div className="flex items-start justify-between mb-3">
                <div className="flex items-start space-x-3 flex-1">
                    {/* Numéro */}
                    <div className={`h-10 w-10 rounded-full flex items-center justify-center font-bold text-lg flex-shrink-0 ${
                        livraison.statut === 'LIVREE' ? 'bg-emerald-200 dark:bg-emerald-800 text-emerald-700 dark:text-emerald-300' :
                        livraison.statut === 'EN_COURS' ? 'bg-brand-200 dark:bg-brand-800 text-brand-700 dark:text-brand-300' :
                        livraison.statut === 'ECHEC' ? 'bg-red-200 dark:bg-red-800 text-red-700 dark:text-red-300' :
                        'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                    }`}>
                        {index + 1}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                        {/* ID et Nom */}
                        <div className="flex items-center flex-wrap gap-2 mb-2">
                            <span className="text-sm font-mono font-bold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 px-2 py-1 rounded">
                                {formatIdBadge(livraison, 'livraison')}
                            </span>
                            <span className="text-lg font-bold text-slate-900 dark:text-white truncate flex-1 min-w-0">
                                {clientName}
                                <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mt-0.5">{clientLabel}</span>
                            </span>
                        </div>


                        {/* Adresse */}
                        <div className="flex items-start mb-2">
                            <svg className="w-4 h-4 text-slate-500 mr-2 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                            <span className="text-sm text-slate-700 dark:text-slate-300">
                                {address}
                            </span>
                        </div>

                         {contactPhone && (
                            <div className="flex items-center mb-2">
                                <svg className="w-4 h-4 text-slate-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                                </svg>
                                <a 
                                    href={`tel:${contactPhone}`} 
                                    className="text-sm font-semibold text-brand-600 hover:text-brand-700"
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    {contactPhone}
                                </a>
                            </div>
                        )}

                        {/* Raison d'échec */}
                        {livraison.statut === 'ECHEC' && livraison.raison_echec && (
                            <div className="flex items-start mb-2">
                                <svg className="w-4 h-4 text-red-500 mr-2 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                </svg>
                                <span className="text-sm text-red-700 dark:text-red-400 font-medium">
                                    {livraison.raison_echec}
                                </span>
                            </div>
                        )}

                        {/* Informations supplémentaires si nécessaire */}
                        <div className="mt-2">
                            {/* Espace réservé pour d'autres informations */}
                        </div>
                    </div>
                </div>

                {/* Statut */}
                <span className={`px-3 py-1 text-xs font-semibold rounded-full border flex-shrink-0 ${
                    livraison.statut === 'EN_ATTENTE' ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800' :
                    livraison.statut === 'EN_COURS' ? 'bg-brand-50 dark:bg-brand-900/20 text-brand-700 dark:text-brand-300 border-brand-200 dark:border-brand-800' :
                    livraison.statut === 'LIVREE' ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800' :
                    livraison.statut === 'ECHEC' ? 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800' :
                    'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-600'
                }`}>
                    {livraison.statut === 'ECHEC' ? 'ÉCHEC' : livraison.statut}
                </span>
            </div>

            {/* Actions */}
            <div className="flex gap-2 mt-3">
                {address && (
                    <button
                        onClick={() => onNavigate(clientInfo)}
                        className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 bg-brand-600 text-white rounded-lg hover:bg-brand-700 transition-all text-sm font-medium active:scale-95"
                    >
                        <MapIcon className="w-4 h-4" />
                        Naviguer
                    </button>
                )}
                {contactPhone && (
                    <button
                        onClick={() => onCall(contactPhone)}
                        className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-all text-sm font-medium active:scale-95"
                    >
                        <PhoneIcon className="w-4 h-4" />
                        Appeler
                    </button>
                )}
            </div>
            <div className="flex gap-2 mt-2">
                {livraison.statut === 'EN_ATTENTE' && (
                    <button
                        onClick={() => onChangeStatus(livraison._id, 'EN_COURS')}
                        className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-800 transition-all text-sm font-medium active:scale-95"
                    >
                        <PlayIcon className="w-4 h-4" />
                        Démarrer
                    </button>
                )}
                {livraison.statut === 'EN_COURS' && (
                    <>
                        <button
                            onClick={() => onChangeStatus(livraison._id, 'LIVREE')}
                            className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-all text-sm font-medium active:scale-95"
                        >
                            <CheckCircleIcon className="w-4 h-4" />
                            Marquer livrée
                        </button>
                        <button
                            onClick={() => onOpenEchecModal(livraison)}
                            className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-all text-sm font-medium active:scale-95"
                        >
                            <XCircleIcon className="w-4 h-4" />
                            Échec
                        </button>
                    </>
                )}
            </div>
        </div>
    );
}