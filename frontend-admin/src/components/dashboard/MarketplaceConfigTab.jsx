import React, { useState, useEffect } from 'react';
import { 
    ShoppingBagIcon, 
    UserIcon, 
    BuildingStorefrontIcon, 
    SparklesIcon,
    InformationCircleIcon
} from '@heroicons/react/24/outline';
import configService from '../../services/configService';

export default function MarketplaceConfigTab({ showMessage }) {
    const [limits, setLimits] = useState({ particular: 10, pdv: 50 });
    const [isLoading, setIsLoading] = useState(false);
    const [isFetching, setIsFetching] = useState(true);

    useEffect(() => {
        const loadConfig = async () => {
            try {
                setIsFetching(true);
                const config = await configService.getConfig('MARKETPLACE_PURCHASE_LIMITS');
                if (config && config.value) {
                    setLimits(config.value);
                }
            } catch (err) {
                console.error('❌ Failed to fetch marketplace limits:', err);
            } finally {
                setIsFetching(false);
            }
        };
        loadConfig();
    }, []);

    const handleSave = async (e) => {
        e.preventDefault();
        try {
            setIsLoading(true);
            await configService.updateConfig({
                key: 'MARKETPLACE_PURCHASE_LIMITS',
                value: {
                    particular: Number(limits.particular),
                    pdv: Number(limits.pdv)
                },
                description: 'Limites d\'achat sur la marketplace (% du stock disponible) par type de compte'
            });
            showMessage('✨ Paramètres de la Marketplace enregistrés avec succès !');
        } catch (err) {
            console.error('❌ Save error:', err);
            showMessage('❌ Erreur lors de l\'enregistrement de la configuration');
        } finally {
            setIsLoading(false);
        }
    };

    if (isFetching) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[400px]">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-brand-600"></div>
                <p className="mt-4 text-sm font-bold text-slate-500">Chargement de la configuration...</p>
            </div>
        );
    }

    return (
        <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
            {/* Header Info Block */}
            <div className="bg-gradient-to-br from-brand-600 to-brand-800 rounded-3xl p-8 text-white shadow-xl relative overflow-hidden">
                <div className="absolute top-0 right-0 -mt-8 -mr-8 h-48 w-48 bg-white/10 rounded-full blur-3xl"></div>
                <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="flex items-center gap-6">
                        <div className="h-16 w-16 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center border border-white/30 shrink-0">
                            <ShoppingBagIcon className="w-10 h-10 text-white" />
                        </div>
                        <div>
                            <h2 className="text-2xl font-black tracking-tight">Limites d'Achat Marketplace</h2>
                            <p className="text-brand-100 text-sm font-bold opacity-90">Contrôlez la quantité maximale qu'un client peut commander (en % du stock)</p>
                        </div>
                    </div>
                    <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl px-5 py-3 flex items-center gap-3 self-start md:self-auto">
                        <SparklesIcon className="w-5 h-5 text-brand-200 animate-pulse" />
                        <span className="text-xs font-black tracking-wider uppercase text-brand-100">Gestion des Flux</span>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Particular Clients Card */}
                <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 border border-slate-100 dark:border-slate-700/50 shadow-soft transition-all hover:shadow-lg group">
                    <div className="flex items-center gap-4 mb-6">
                        <div className="h-12 w-12 bg-blue-50 dark:bg-blue-900/20 rounded-xl flex items-center justify-center text-blue-600 dark:text-blue-400 group-hover:scale-110 transition-transform">
                            <UserIcon className="w-6 h-6" />
                        </div>
                        <div>
                            <h3 className="font-black text-slate-900 dark:text-white uppercase tracking-tight">Clients Particuliers</h3>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Public Retail</p>
                        </div>
                    </div>
                    
                    <div className="space-y-4">
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">
                            Limite de commande (% du stock)
                        </label>
                        <div className="relative">
                            <input
                                type="number"
                                min="1"
                                max="100"
                                className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-black text-2xl text-slate-900 dark:text-white"
                                value={limits.particular}
                                onChange={(e) => setLimits({ ...limits, particular: e.target.value })}
                            />
                            <span className="absolute right-6 top-1/2 -translate-y-1/2 text-2xl font-black text-slate-300">%</span>
                        </div>
                        <p className="text-xs text-slate-400 font-medium leading-relaxed">
                            Si un produit a 100 unités en stock, le client pourra en commander au maximum {Math.floor(100 * (limits.particular / 100))}.
                        </p>
                    </div>
                </div>

                {/* PDV Clients Card */}
                <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 border border-slate-100 dark:border-slate-700/50 shadow-soft transition-all hover:shadow-lg group">
                    <div className="flex items-center gap-4 mb-6">
                        <div className="h-12 w-12 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl flex items-center justify-center text-emerald-600 dark:text-emerald-400 group-hover:scale-110 transition-transform">
                            <BuildingStorefrontIcon className="w-6 h-6" />
                        </div>
                        <div>
                            <h3 className="font-black text-slate-900 dark:text-white uppercase tracking-tight">Points de Vente (PDV)</h3>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">B2B Business</p>
                        </div>
                    </div>
                    
                    <div className="space-y-4">
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">
                            Limite de commande (% du stock)
                        </label>
                        <div className="relative">
                            <input
                                type="number"
                                min="1"
                                max="100"
                                className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-2xl focus:outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all font-black text-2xl text-slate-900 dark:text-white"
                                value={limits.pdv}
                                onChange={(e) => setLimits({ ...limits, pdv: e.target.value })}
                            />
                            <span className="absolute right-6 top-1/2 -translate-y-1/2 text-2xl font-black text-slate-300">%</span>
                        </div>
                        <p className="text-xs text-slate-400 font-medium leading-relaxed">
                            Si un produit a 100 unités en stock, le PDV pourra en commander au maximum {Math.floor(100 * (limits.pdv / 100))}.
                        </p>
                    </div>
                </div>
            </div>

            {/* Bottom Info & Action */}
            <div className="flex flex-col md:flex-row items-center gap-6 pt-4">
                <div className="flex-1 flex items-start gap-4 p-6 bg-slate-100 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700">
                    <InformationCircleIcon className="w-6 h-6 text-slate-400 shrink-0 mt-0.5" />
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium leading-relaxed">
                        Les limites s'appliquent en temps réel sur la marketplace. Un utilisateur ne pourra pas ajouter au panier une quantité supérieure à sa limite calculée. <strong>Note :</strong> Les administrateurs ne sont pas soumis à ces limites lors de la création de commandes manuelles.
                    </p>
                </div>
                
                <button
                    onClick={handleSave}
                    disabled={isLoading}
                    className="w-full md:w-auto px-10 py-5 bg-brand-600 hover:bg-brand-700 text-white font-black text-xs uppercase tracking-[0.2em] rounded-2xl shadow-xl shadow-brand-600/20 active:scale-95 transition-all disabled:opacity-50 shrink-0"
                >
                    {isLoading ? 'Enregistrement...' : 'Enregistrer les Limites'}
                </button>
            </div>
        </div>
    );
}
