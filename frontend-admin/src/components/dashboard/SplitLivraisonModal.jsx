import { useState, useEffect, useMemo } from 'react';
import Modal from '../common/Modal';
import { getImageUrl } from '../../utils/imageUtils';
import { 
    TruckIcon, 
    ScaleIcon, 
    CheckCircleIcon, 
    ArrowPathIcon,
    ChevronDoubleRightIcon,
    AdjustmentsHorizontalIcon
} from '@heroicons/react/24/outline';

const SplitLivraisonModal = ({ isOpen, onClose, onSplit, livraison, truckCapacity }) => {
    const [lignesGarder, setLignesGarder] = useState([]);
    const [loading, setLoading] = useState(false);
    
    const targetWeight = livraison?.availableSpace !== undefined ? livraison.availableSpace : (truckCapacity * 0.9);

    useEffect(() => {
        if (isOpen && livraison) {
            setLignesGarder(livraison.lignesLivraison.map(l => {
                const isLot = !!l.lot;
                const qtyUnitaire = l.lot?.quantite_unitaire || 1;
                return {
                    ...l,
                    isLot,
                    qtyUnitaire,
                    quantiteGarder: l.quantite // Toujours stocké en UNITES en interne
                };
            }));
        }
    }, [isOpen, livraison]);

    const totalWeightGarder = useMemo(() => {
        return lignesGarder.reduce((sum, l) => {
            const pU = parseFloat(l.produit?.poids_unitaire || 0);
            const qty = parseInt(l.quantiteGarder) || 0;
            return sum + (qty * pU);
        }, 0);
    }, [lignesGarder]);

    const handleUpdateQty = (index, val, isLotUpdate = false) => {
        const newLignes = [...lignesGarder];
        const ligne = newLignes[index];
        const qtyUnitaire = ligne.qtyUnitaire;
        
        let newUnits;
        if (isLotUpdate) {
            newUnits = val * qtyUnitaire;
        } else {
            newUnits = val;
        }

        const maxUnits = ligne.quantite;
        ligne.quantiteGarder = Math.max(0, Math.min(newUnits, maxUnits));
        setLignesGarder(newLignes);
    };

    const handleAutoFill = () => {
        let currentWeight = 0;
        
        // Vérifier si au moins un produit a un poids
        const hasWeights = lignesGarder.some(l => parseFloat(l.produit?.poids_unitaire) > 0);

        if (!hasWeights) {
            // FALLBACK: Si aucun poids n'est défini, on prend 90% de la quantité totale d'articles
            const totalQty = lignesGarder.reduce((sum, l) => sum + (l.quantite || 0), 0);
            const targetQty = Math.floor(totalQty * 0.9);
            let currentQty = 0;

            const newLignes = lignesGarder.map(l => {
                const max = l.quantite;
                if (currentQty >= targetQty) return { ...l, quantiteGarder: 0 };
                
                const toKeep = Math.min(max, targetQty - currentQty);
                currentQty += toKeep;
                return { ...l, quantiteGarder: toKeep };
            });
            setLignesGarder(newLignes);
            return;
        }

        // LOGIQUE NORMALE (basée sur le poids)
        const newLignes = lignesGarder.map(l => {
            const pU = parseFloat(l.produit?.poids_unitaire || 0);
            const max = l.quantite;
            
            if (pU <= 0) return { ...l, quantiteGarder: max }; // On garde les produits sans poids par défaut

            if (currentWeight >= targetWeight) {
                return { ...l, quantiteGarder: 0 };
            }
            
            const remaining = targetWeight - currentWeight;
            const canFit = Math.floor(remaining / pU);
            const toKeep = Math.max(0, Math.min(max, canFit));
            
            currentWeight += toKeep * pU;
            return { ...l, quantiteGarder: toKeep };
        });
        setLignesGarder(newLignes);
    };

    const handleConfirm = async () => {
        setLoading(true);
        try {
            const manualLignes = lignesGarder.map(l => ({
                produit: l.produit._id || l.produit,
                quantite: l.quantiteGarder,
                lot: l.lot?._id || l.lot
            }));
            
            await onSplit(livraison._id, targetWeight, manualLignes);
            onClose();
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    if (!livraison) return null;

    const percentage = Math.min(100, (totalWeightGarder / truckCapacity) * 100);
    const targetPercentage = (targetWeight / truckCapacity) * 100;

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Division de Livraison (Smart Split)">
            <div className="space-y-6 max-h-[80vh] overflow-y-auto pr-2 custom-scrollbar">
                {/* Header Info */}
                <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-700">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-brand-100 dark:bg-brand-900/30 text-brand-600 rounded-lg">
                                <TruckIcon className="w-5 h-5" />
                            </div>
                            <div>
                                <h3 className="font-bold text-slate-800 dark:text-slate-100">Capacité Camion : {truckCapacity} kg</h3>
                                <p className="text-xs text-slate-500">Cible d'optimisation (90%) : <span className="font-bold text-brand-600">{targetWeight.toFixed(1)} kg</span></p>
                            </div>
                        </div>
                        <button 
                            onClick={handleAutoFill}
                            className="text-xs bg-white dark:bg-slate-700 text-brand-600 dark:text-brand-400 px-3 py-1.5 rounded-lg border border-brand-200 dark:border-brand-800 font-bold hover:bg-brand-50 transition-colors flex items-center gap-1.5"
                        >
                            <ArrowPathIcon className="w-3.5 h-3.5" />
                            REMPLISSAGE AUTO (90%)
                        </button>
                    </div>

                    {/* Progress Bar */}
                    <div className="relative h-4 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden mb-2">
                        {/* Poids déjà occupé par d'autres livraisons */}
                        <div 
                            className="absolute top-0 left-0 h-full bg-slate-400 dark:bg-slate-500 opacity-50"
                            style={{ width: `${(livraison.otherLivsWeight / truckCapacity) * 100}%` }}
                        ></div>
                        {/* Poids de la livraison actuelle (partie gardée) */}
                        <div 
                            className={`absolute top-0 h-full transition-all duration-500 ${
                                (livraison.otherLivsWeight + totalWeightGarder) > truckCapacity ? 'bg-rose-500' : 
                                (livraison.otherLivsWeight + totalWeightGarder) > (truckCapacity * 0.9) ? 'bg-amber-500' : 'bg-brand-500'
                            }`}
                            style={{ 
                                left: `${(livraison.otherLivsWeight / truckCapacity) * 100}%`,
                                width: `${(totalWeightGarder / truckCapacity) * 100}%` 
                            }}
                        ></div>
                        {/* Target line (90%) */}
                        <div 
                            className="absolute top-0 h-full border-l-2 border-white/50 border-dashed"
                            style={{ left: `${targetPercentage}%` }}
                        ></div>
                    </div>
                    <div className="flex justify-between text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                        <span>Total Voyage: {(livraison.otherLivsWeight + totalWeightGarder).toFixed(1)} kg</span>
                        <span className={(livraison.otherLivsWeight + totalWeightGarder) > (truckCapacity * 0.9) ? 'text-amber-500' : 'text-brand-500'}>
                            Cible: {(truckCapacity * 0.9).toFixed(1)} kg
                        </span>
                        <span>Max: {truckCapacity} kg</span>
                    </div>
                </div>

                {/* Products List */}
                <div className="space-y-3">
                    <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                        <AdjustmentsHorizontalIcon className="w-4 h-4" />
                        Ajuster les quantités à GARDER dans ce voyage
                    </h4>
                    
                    <div className="grid gap-3">
                        {lignesGarder.map((ligne, idx) => {
                            const curLots = Math.floor(ligne.quantiteGarder / ligne.qtyUnitaire);
                            const maxLots = Math.floor(ligne.quantite / ligne.qtyUnitaire);

                            return (
                                <div key={idx} className="flex items-center gap-4 bg-white dark:bg-slate-800 p-3 rounded-xl border border-slate-100 dark:border-slate-700 hover:border-brand-200 dark:hover:border-brand-800 transition-colors group">
                                    <div className="h-12 w-12 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 flex-shrink-0 overflow-hidden">
                                        <img 
                                            src={getImageUrl(ligne.produit?.image)} 
                                            alt="" 
                                            className="w-full h-full object-cover"
                                            onError={(e) => e.target.src = 'https://via.placeholder.com/100?text=Prod'}
                                        />
                                    </div>
                                    
                                    <div className="flex-1 min-w-0">
                                        <h5 className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">{ligne.produit?.nom}</h5>
                                        <div className="flex flex-wrap items-center gap-2 mt-1">
                                            {ligne.lot ? (
                                                <span className="px-2 py-0.5 bg-brand-50 dark:bg-brand-900/20 text-brand-600 dark:text-brand-400 rounded text-[10px] font-bold border border-brand-100 dark:border-brand-800">
                                                    Lot: {ligne.lot.nom} ({ligne.qtyUnitaire} u)
                                                </span>
                                            ) : (
                                                <span className="text-[10px] text-slate-500 font-medium">Poids: {(ligne.produit?.poids_unitaire || 0).toFixed(2)} kg/u</span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex flex-col items-end gap-1">
                                        <div className="flex items-center bg-slate-50 dark:bg-slate-900 rounded-lg p-1 border border-slate-100 dark:border-slate-700 shadow-inner">
                                            <button 
                                                type="button"
                                                onClick={() => handleUpdateQty(idx, (ligne.isLot ? curLots : ligne.quantiteGarder) - 1, ligne.isLot)}
                                                className="w-8 h-8 flex items-center justify-center hover:bg-white dark:hover:bg-slate-800 rounded-md text-slate-500 hover:text-brand-600 transition-all active:scale-90 font-bold"
                                            >
                                                -
                                            </button>
                                            <div className="flex flex-col items-center">
                                                <input 
                                                    type="number"
                                                    className="w-16 text-center bg-transparent border-none text-sm font-bold text-brand-600 focus:ring-0 p-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                                    value={ligne.isLot ? curLots : ligne.quantiteGarder}
                                                    onChange={(e) => {
                                                        const val = e.target.value === '' ? 0 : parseInt(e.target.value);
                                                        handleUpdateQty(idx, val, ligne.isLot);
                                                    }}
                                                />
                                                {ligne.isLot && <span className="text-[9px] text-slate-400 font-bold uppercase">Lots</span>}
                                            </div>
                                            <button 
                                                type="button"
                                                onClick={() => handleUpdateQty(idx, (ligne.isLot ? curLots : ligne.quantiteGarder) + 1, ligne.isLot)}
                                                className="w-8 h-8 flex items-center justify-center hover:bg-white dark:hover:bg-slate-800 rounded-md text-slate-500 hover:text-brand-600 transition-all active:scale-90 font-bold"
                                            >
                                                +
                                            </button>
                                        </div>
                                        <span className="text-[10px] font-bold text-slate-400">
                                            sur {ligne.isLot ? maxLots : ligne.quantite} {ligne.isLot ? 'lots' : 'dispo.'}
                                            {ligne.isLot && <span className="ml-1 text-slate-300">({ligne.quantiteGarder} u)</span>}
                                        </span>
                                    </div>

                                    <div className="w-24 text-right">
                                        <span className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
                                            {( (parseInt(ligne.quantiteGarder) || 0) * (parseFloat(ligne.produit?.poids_unitaire) || 0) ).toFixed(1)} kg
                                        </span>
                                        <span className="text-[9px] text-slate-400 font-medium">
                                            Unit: {(parseFloat(ligne.produit?.poids_unitaire) || 0).toFixed(2)}kg
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Footer Action */}
                <div className="pt-4 border-t border-slate-100 dark:border-slate-700 flex flex-col gap-3">
                    <div className="flex items-start gap-3 p-3 bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 rounded-xl text-xs">
                        <ScaleIcon className="w-5 h-5 flex-shrink-0 mt-0.5" />
                        <p>
                            Les quantités non sélectionnées ({ (livraison.poids_total - totalWeightGarder).toFixed(1) } kg) seront 
                            <span className="font-bold underline ml-1">automatiquement déplacées</span> vers une nouvelle livraison pour un voyage ultérieur.
                        </p>
                    </div>

                    <div className="flex justify-end gap-3 mt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-5 py-2.5 text-sm font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
                        >
                            Annuler
                        </button>
                        <button
                            type="button"
                            disabled={loading || totalWeightGarder === 0 || totalWeightGarder > truckCapacity}
                            onClick={handleConfirm}
                            className="btn-primary bg-brand-600 hover:bg-brand-700 text-white shadow-soft rounded-xl px-8 py-2.5 font-bold transition-all active:scale-95 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {loading ? (
                                <ArrowPathIcon className="w-5 h-5 animate-spin" />
                            ) : (
                                <ChevronDoubleRightIcon className="w-5 h-5" />
                            )}
                            CONFIRMER LA DIVISION
                        </button>
                    </div>
                </div>
            </div>
        </Modal>
    );
};

export default SplitLivraisonModal;
