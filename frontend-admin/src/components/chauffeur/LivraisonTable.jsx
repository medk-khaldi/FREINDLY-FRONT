import { 
    PhoneIcon, 
    MapIcon, 
    CheckCircleIcon, 
    XCircleIcon,
    PlayIcon,
    ClockIcon
} from '@heroicons/react/24/outline';
import { formatIdBadge } from "../../utils/idFormatter";
import { getClientInfo } from "../../utils/clientInfoUtils";


export default function LivraisonTable({ 
    livraisons, 
    onNavigate, 
    onCall, 
    onChangeStatus,
    onOpenEchecModal
}) {
    const getStatusBadge = (statut) => {
        const statusConfig = {
            'EN_ATTENTE': { 
                bg: 'bg-amber-50', 
                text: 'text-amber-700', 
                border: 'border-amber-200',
                label: 'En attente'
            },
            'EN_COURS': { 
                bg: 'bg-blue-50', 
                text: 'text-blue-700', 
                border: 'border-blue-200',
                label: 'En cours'
            },
            'LIVREE': { 
                bg: 'bg-emerald-50', 
                text: 'text-emerald-700', 
                border: 'border-emerald-200',
                label: 'Livrée'
            },
            'ECHEC': { 
                bg: 'bg-red-50', 
                text: 'text-red-700', 
                border: 'border-red-200',
                label: 'Échec'
            }
        };

        const config = statusConfig[statut] || statusConfig['EN_ATTENTE'];
        
        return (
            <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium border ${config.bg} ${config.text} ${config.border}`}>
                {config.label}
            </span>
        );
    };

    if (livraisons.length === 0) {
        return (
            <div className="bg-white rounded-lg border border-slate-200 p-8 text-center">
                <div className="text-slate-500">
                    <ClockIcon className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                    <p className="text-sm">Aucune livraison assignée</p>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200">
                    <thead className="bg-slate-50">
                        <tr>
                            <th className="px-3 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                                #
                            </th>
                            <th className="px-3 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                                Client
                            </th>
                            <th className="px-3 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                                Adresse
                            </th>
                            <th className="px-3 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                                Statut
                            </th>
                            <th className="px-3 py-3 text-right text-xs font-medium text-slate-500 uppercase tracking-wider">
                                Actions
                            </th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-slate-200">
                        {livraisons
                            .sort((a, b) => {
                                const statusPriority = { 'EN_COURS': 1, 'EN_ATTENTE': 2, 'LIVREE': 3, 'ECHEC': 4 };
                                return (statusPriority[a.statut] || 99) - (statusPriority[b.statut] || 99);
                            })
                            .map((livraison, index) => {
                                const pointDeVente = livraison.commande?.pointDeVente;
                                
                                return (
                                    <tr key={livraison._id} className={`hover:bg-slate-50 ${
                                        livraison.statut === 'EN_COURS' ? 'bg-blue-25' : ''
                                    }`}>
                                        {/* Numéro */}
                                        <td className="px-3 py-4 whitespace-nowrap">
                                            <div className="flex items-center">
                                                <span className="text-xs font-mono font-semibold text-slate-600 bg-slate-100 px-2 py-1 rounded">
                                                    {formatIdBadge(livraison, 'livraison')}
                                                </span>
                                            </div>
                                        </td>

                                        {/* Client */}
                                        <td className="px-3 py-4">
                                            {(() => {
                                                const clientInfo = getClientInfo(livraison.commande);
                                                return (
                                                    <div>
                                                        <div className="text-sm font-black text-slate-900 dark:text-white">
                                                            {clientInfo.nom}
                                                        </div>
                                                        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                                                            {clientInfo.label}
                                                        </div>
                                                        {clientInfo.telephone && (
                                                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                                                📞 {clientInfo.telephone}
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })()}
                                        </td>

                                        {/* Adresse */}
                                        <td className="px-3 py-4">
                                            {(() => {
                                                const clientInfo = getClientInfo(livraison.commande);
                                                return (
                                                    <div className="text-sm text-slate-700 dark:text-slate-300 max-w-xs font-medium">
                                                        {clientInfo.adresse || 'Adresse non disponible'}
                                                    </div>
                                                );
                                            })()}
                                        </td>

                                        {/* Statut */}
                                        <td className="px-3 py-4 whitespace-nowrap">
                                            <div className="space-y-1">
                                                {getStatusBadge(livraison.statut)}
                                                {livraison.statut === 'ECHEC' && livraison.raison_echec && (
                                                    <div className="text-xs text-red-600 max-w-xs">
                                                        {livraison.raison_echec}
                                                    </div>
                                                )}
                                            </div>
                                        </td>

                                        {/* Actions */}
                                        <td className="px-3 py-4 whitespace-nowrap text-right">
                                            <div className="flex items-center justify-end space-x-1">
                                                {/* Navigation */}
                                                {(() => {
                                                    const clientInfo = getClientInfo(livraison.commande);
                                                    return (
                                                        <>
                                                            {clientInfo.adresse && (
                                                                <button
                                                                    onClick={() => onNavigate(clientInfo)}
                                                                    className="p-1.5 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-700 rounded transition-colors"
                                                                    title="Navigation GPS"
                                                                >
                                                                    <MapIcon className="w-4 h-4" />
                                                                </button>
                                                            )}
                                                            
                                                            {/* Téléphone */}
                                                            {clientInfo.telephone && (
                                                                <button
                                                                    onClick={() => onCall(clientInfo.telephone)}
                                                                    className="p-1.5 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 rounded transition-colors"
                                                                    title="Appeler"
                                                                >
                                                                    <PhoneIcon className="w-4 h-4" />
                                                                </button>
                                                            )}
                                                        </>
                                                    );
                                                })()}
                                                
                                                {/* Actions selon le statut */}
                                                {livraison.statut === 'EN_ATTENTE' && (
                                                    <button
                                                        onClick={() => onChangeStatus(livraison._id, 'EN_COURS')}
                                                        className="p-1.5 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded transition-colors"
                                                        title="Démarrer"
                                                    >
                                                        <PlayIcon className="w-4 h-4" />
                                                    </button>
                                                )}
                                                
                                                {livraison.statut === 'EN_COURS' && (
                                                    <>
                                                        <button
                                                            onClick={() => onChangeStatus(livraison._id, 'LIVREE')}
                                                            className="p-1.5 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 rounded transition-colors"
                                                            title="Marquer livrée"
                                                        >
                                                            <CheckCircleIcon className="w-4 h-4" />
                                                        </button>
                                                        <button
                                                            onClick={() => onOpenEchecModal(livraison)}
                                                            className="p-1.5 text-red-600 hover:text-red-700 hover:bg-red-50 rounded transition-colors"
                                                            title="Marquer en échec"
                                                        >
                                                            <XCircleIcon className="w-4 h-4" />
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}