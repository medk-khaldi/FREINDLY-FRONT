import React, { useState, useEffect } from 'react';
import Modal from '../common/Modal';
import { PlusIcon, TrashIcon, BanknotesIcon, CreditCardIcon, DocumentDuplicateIcon } from '@heroicons/react/24/outline';
import { getClientInfo } from '../../utils/clientInfoUtils';


export default function PaymentModal({ 
    isOpen, 
    onClose, 
    onConfirm, 
    livraison,
    totalAmount 
}) {
    const isCardOrder = livraison?.commande?.mode_paiement === 'CARTE' || livraison?.commande?.mode_paiement === 'CARTE_STRIPE' || livraison?.commande?.mode_paiement === 'stripe';
    const isOrderPaid = livraison?.commande?.statut_paiement === 'PAYEE' || livraison?.commande?.statut_paiement === 'PAYEE_CARTE';

    const isOverPaid = (livraison?.montant_paye || 0) > totalAmount + 0.001;
    const isExactPrePaid = (isCardOrder || isOrderPaid || livraison?.statut_paiement === 'PAYEE' || (totalAmount > 0 && totalAmount <= (livraison?.montant_paye || 0))) && !isOverPaid;

    const rawResteInitial = isOverPaid || isExactPrePaid ? 0 : Math.max(0, totalAmount - (livraison?.montant_paye || 0));
    const resteAReglerInitial = Math.round(rawResteInitial * 1000) / 1000;

    const [paiements, setPaiements] = useState([
        { id: Date.now(), methode: 'ESPECES', montant: resteAReglerInitial }
    ]);

    // Reset weights when opening
    useEffect(() => {
        if (isOpen) {
            const rawReste = isOverPaid || isExactPrePaid ? 0 : Math.max(0, totalAmount - (livraison?.montant_paye || 0));
            const reste = Math.round(rawReste * 1000) / 1000;
            setPaiements([{ id: Date.now(), methode: 'ESPECES', montant: reste }]);
        }
    }, [isOpen, totalAmount, livraison?.montant_paye, isOverPaid, isExactPrePaid]);

    const totalPayeRaw = paiements.reduce((sum, p) => sum + (parseFloat(p.montant) || 0), 0);
    const totalPaye = Math.round(totalPayeRaw * 1000) / 1000;
    const resteAPayer = Math.max(0, Math.round((resteAReglerInitial - totalPaye) * 1000) / 1000);
    
    // Déterminer si le montant saisi est suffisant (Tolérance de 1 DT comme demandé par le client)
    // Exemple: 258.01 DT avec 258 DT payés -> Suffisant ✓
    const totalEffectif = totalPaye + (livraison?.montant_paye || 0);
    const isSufficient = totalPaye > 0 && (totalEffectif >= totalAmount - 0.999);


    const addPaiement = () => {
        if (resteAPayer <= 0) return;
        setPaiements([...paiements, { 
            id: Date.now(), 
            methode: 'ESPECES', 
            montant: resteAPayer 
        }]);
    };

    const removePaiement = (id) => {
        if (paiements.length > 1) {
            setPaiements(paiements.filter(p => p.id !== id));
        }
    };

    const updatePaiement = (id, field, value) => {
        if (field === 'montant') {
            const val = parseFloat(value) || 0;
            const otherPaiementsTotalRaw = paiements
                .filter(p => p.id !== id)
                .reduce((sum, p) => sum + (parseFloat(p.montant) || 0), 0);
            const otherPaiementsTotal = Math.round(otherPaiementsTotalRaw * 1000) / 1000;
            
            // Si la nouvelle valeur fait dépasser le total autorisé, on plafonne
            if (otherPaiementsTotal + val > resteAReglerInitial + 0.001) {
                const maxPossibleRaw = Math.max(0, resteAReglerInitial - otherPaiementsTotal);
                const maxPossible = Math.round(maxPossibleRaw * 1000) / 1000;
                setPaiements(paiements.map(p => p.id === id ? { ...p, [field]: maxPossible } : p));
                return;
            }
        }
        setPaiements(paiements.map(p => p.id === id ? { ...p, [field]: value } : p));
    };

    const handleConfirm = () => {
        onConfirm({
            paiements: paiements.map(p => ({
                methode: p.methode,
                montant: parseFloat(p.montant) || 0
            })),
            montant_paye: totalPaye,
            montant_total: totalAmount
        });
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="Détails du Paiement"
            size="lg"
        >
            <div className="space-y-6">
                {/* CAS : Paiement en avance — facture déjà payée ou reste à 0 mais pas encore livrée */}
                {/* CAS : Trop payé (Avance > Total recalculé) */}
                {isOverPaid && livraison?.statut !== 'LIVREE' ? (
                    <div className="animate-fade-in space-y-6">
                        {/* Refund Information Banner */}
                        <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-800/50 p-6 rounded-2xl flex flex-col items-center text-center gap-4 shadow-sm">
                            <div className="w-16 h-16 bg-amber-500 text-white rounded-full flex items-center justify-center shadow-lg shadow-amber-500/30 animate-bounce-subtle">
                                <BanknotesIcon className="w-8 h-8" />
                            </div>
                            <div>
                                <h3 className="text-xl font-black text-amber-900 dark:text-amber-100 uppercase tracking-tight">
                                    {totalAmount === 0 ? "Remboursement Total" : "Remboursement à prévoir"}
                                </h3>
                                <p className="text-sm text-amber-600 dark:text-amber-400 mt-1 font-medium">
                                    {totalAmount === 0 
                                        ? "La livraison est vide ou a échoué. L'intégralité de l'avance doit être remboursée."
                                        : "Le client a payé plus que le montant final de la livraison."}
                                </p>
                            </div>
                        </div>

                        {/* Refund Recap Card */}
                        <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 space-y-4">
                            <div className="flex justify-between items-center pb-4 border-b border-slate-200 dark:border-slate-700">
                                <span className="text-slate-500 dark:text-slate-400 font-bold text-xs uppercase tracking-widest">Payé en avance</span>
                                <span className="text-xl font-black text-slate-900 dark:text-white">
                                    {(livraison?.montant_paye || 0).toLocaleString('fr-FR')} <span className="text-sm text-slate-400">DT</span>
                                </span>
                            </div>
                            <div className="flex justify-between items-center pb-4 border-b border-slate-200 dark:border-slate-700">
                                <span className="text-slate-500 dark:text-slate-400 font-bold text-xs uppercase tracking-widest">Total Livraison réelle</span>
                                <span className="text-xl font-black text-slate-900 dark:text-white">
                                    {totalAmount.toLocaleString('fr-FR')} <span className="text-sm text-slate-400">DT</span>
                                </span>
                            </div>
                            <div className="flex justify-between items-center pt-2">
                                <span className="text-rose-600 dark:text-rose-400 font-black text-sm uppercase tracking-widest">Différence à rembourser</span>
                                <span className="text-2xl font-black text-rose-600 dark:text-rose-400">
                                    {((livraison?.montant_paye || 0) - totalAmount).toLocaleString('fr-FR')} <span className="text-sm">DT</span>
                                </span>
                            </div>
                        </div>

                        <div className="pt-2">
                            <button
                                onClick={() => onConfirm({ 
                                    paiements: [], // Pas de nouveau paiement
                                    montant_total: totalAmount 
                                })}
                                className="w-full bg-amber-600 hover:bg-amber-700 text-white font-black py-4 rounded-2xl shadow-xl shadow-amber-600/20 transition-all transform hover:scale-[1.01] active:scale-[0.99] flex items-center justify-center gap-3 uppercase tracking-widest"
                            >
                                Valider la Livraison
                            </button>
                            <button
                                onClick={onClose}
                                className="w-full mt-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 font-bold text-sm py-2 transition-colors uppercase tracking-widest"
                            >
                                Retour
                            </button>
                        </div>
                    </div>
                ) : isExactPrePaid && livraison?.statut !== 'LIVREE' ? (
                    <div className="animate-fade-in space-y-6">
                        {/* Information Banner */}
                        <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800/50 p-6 rounded-2xl flex flex-col items-center text-center gap-4 shadow-sm">
                            <div className="w-16 h-16 bg-emerald-500 text-white rounded-full flex items-center justify-center shadow-lg shadow-emerald-500/30 animate-bounce-subtle">
                                {isCardOrder ? <CreditCardIcon className="w-8 h-8" /> : <BanknotesIcon className="w-8 h-8" />}
                            </div>
                            <div>
                                <h3 className="text-xl font-black text-emerald-900 dark:text-emerald-100 uppercase tracking-tight">
                                    {isCardOrder ? "Payé par Carte Bancaire en Ligne" : "Facture Déjà Réglée"}
                                </h3>
                                <p className="text-sm text-emerald-600 dark:text-emerald-400 mt-1 font-medium">
                                    {isCardOrder ? "Le client a réglé l'intégralité de sa commande en ligne via Stripe." : "Ce client a déjà effectué le paiement en avance pour cette livraison."}
                                </p>
                            </div>
                        </div>

                        {/* Recap Card */}
                        <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl p-6">
                            <div className="flex justify-between items-center mb-4 pb-4 border-b border-slate-200 dark:border-slate-700">
                                <span className="text-slate-500 dark:text-slate-400 font-bold text-xs uppercase tracking-widest">Montant de la Facture</span>
                                <span className="text-2xl font-black text-slate-900 dark:text-white">
                                    {(livraison?.montant_paye || totalAmount).toLocaleString('fr-FR')} <span className="text-sm text-slate-400">DT</span>
                                </span>
                            </div>
                            <div className="flex items-center gap-3 text-emerald-600 dark:text-emerald-400">
                                <div className="w-5 h-5 bg-emerald-100 dark:bg-emerald-900/50 rounded-full flex items-center justify-center">
                                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                    </svg>
                                </div>
                                <span className="text-sm font-black uppercase tracking-wide">
                                    {isCardOrder ? "Paiement en ligne sécurisé (Stripe)" : "Règlement déjà validé par le responsable"}
                                </span>
                            </div>
                        </div>

                        <div className="pt-2">
                            <button
                                onClick={() => onConfirm({ 
                                    paiements: isCardOrder ? [{ methode: 'CARTE', montant: totalAmount }] : [], 
                                    montant_total: totalAmount 
                                })}
                                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-4 rounded-2xl shadow-xl shadow-emerald-600/20 transition-all transform hover:scale-[1.01] active:scale-[0.99] flex items-center justify-center gap-3 uppercase tracking-widest"
                            >
                                Valider la Livraison {isCardOrder ? "sans encaissement" : "sans paiement"}
                            </button>
                            <button
                                onClick={onClose}
                                className="w-full mt-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 font-bold text-sm py-2 transition-colors uppercase tracking-widest"
                            >
                                Retour
                            </button>
                        </div>
                    </div>
                ) : (
                    <>
                        {/* Total Information Card */}
                        <div className="bg-gradient-to-br from-indigo-600 to-indigo-700 rounded-2xl p-6 text-white shadow-lg overflow-hidden relative">
                            <div className="relative z-10">
                                <div className="flex justify-between items-start mb-4">
                                    <div>
                                        <p className="text-indigo-100 text-[10px] font-black uppercase tracking-wider mb-1">Montant Total Livraison</p>
                                        <p className="text-xl font-bold">{totalAmount.toLocaleString('fr-FR')} DT</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-indigo-100 text-[10px] font-black uppercase tracking-wider mb-1">Déjà Payé (Avance)</p>
                                        <p className="text-xl font-bold text-emerald-300">{(livraison?.montant_paye || 0).toLocaleString('fr-FR')} DT</p>
                                    </div>
                                </div>
                                
                                <div className="pt-4 border-t border-indigo-500/30">
                                    <p className="text-indigo-100 text-xs font-medium uppercase tracking-widest mb-1">RESTE À ENCAISSER</p>
                                    <div className="flex items-baseline gap-2">
                                        <span className="text-4xl font-black">{(totalAmount - (livraison?.montant_paye || 0)).toLocaleString('fr-FR')}</span>
                                        <span className="text-xl font-medium text-indigo-200">DT</span>
                                    </div>
                                </div>

                                <div className="mt-4 pt-4 border-t border-indigo-500/30 flex justify-between items-center text-[10px] font-bold uppercase tracking-widest">
                                    {(() => {
                                        const info = getClientInfo(livraison?.commande);
                                        return (
                                            <span className="text-indigo-200">{info.label}: {info.nom}</span>
                                        );
                                    })()}
                                </div>
                            </div>
                            {/* Background decoration */}
                            <div className="absolute top-[-20%] right-[-10%] w-40 h-40 bg-white/10 rounded-full blur-3xl"></div>
                        </div>

                        {/* Payment Methods List */}
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <h3 className="text-sm font-black text-gray-500 dark:text-gray-400 uppercase tracking-wider px-1">Méthodes de Paiement</h3>
                                    {isSufficient && (
                                        <span className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-tight animate-pulse">
                                            Montant suffisant ✓
                                        </span>
                                    )}
                                </div>

                                <span className="text-xs font-medium text-gray-400">Total saisi: {totalPaye.toLocaleString('fr-FR')} DT</span>
                            </div>


                            <div className="space-y-3">
                                {paiements.map((p, index) => (
                                    <div key={p.id} className="group flex flex-col sm:flex-row items-stretch gap-3 p-4 bg-gray-50 dark:bg-slate-800/50 rounded-2xl border border-gray-100 dark:border-slate-700 transition-all hover:border-indigo-200 dark:hover:border-indigo-900/50">
                                        {/* Mobile Index & Trash */}
                                        <div className="flex items-center justify-between mb-2 sm:mb-0 sm:hidden">
                                             <span className="text-xs font-bold text-indigo-600">PAIEMENT #{index + 1}</span>
                                             {paiements.length > 1 && (
                                                 <button onClick={() => removePaiement(p.id)} className="p-2 text-rose-500 bg-rose-50 rounded-lg">
                                                     <TrashIcon className="w-4 h-4" />
                                                 </button>
                                             )}
                                        </div>

                                        {/* Select Method */}
                                        <div className="flex-1">
                                            <div className="grid grid-cols-3 gap-2 h-full">
                                                {[
                                                    { id: 'ESPECES', label: 'Cash', icon: <BanknotesIcon className="w-4 h-4" /> },
                                                    { id: 'CHEQUE', label: 'Chèque', icon: <DocumentDuplicateIcon className="w-4 h-4" /> },
                                                    { id: 'VIREMENT', label: 'Vir.', icon: <CreditCardIcon className="w-4 h-4" /> }
                                                ].map(m => (
                                                    <button
                                                        key={m.id}
                                                        onClick={() => updatePaiement(p.id, 'methode', m.id)}
                                                        className={`flex flex-col items-center justify-center gap-1.5 py-2 px-1 rounded-xl text-[10px] font-bold border-2 transition-all ${
                                                            p.methode === m.id
                                                                ? 'bg-indigo-50 border-indigo-600 text-indigo-700 dark:bg-indigo-900/30 dark:border-indigo-500 dark:text-indigo-300'
                                                                : 'bg-white border-gray-200 text-gray-400 hover:border-gray-300 dark:bg-slate-800 dark:border-slate-700'
                                                        }`}
                                                    >
                                                        {m.icon}
                                                        {m.label}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Amount Input */}
                                        <div className="flex-[1.2] relative">
                                            <input
                                                type="number"
                                                value={p.montant}
                                                onChange={(e) => updatePaiement(p.id, 'montant', e.target.value)}
                                                onFocus={(e) => {
                                                    e.target.select();
                                                    // Fix mobile keyboard overlap
                                                    if (window.innerWidth < 640) {
                                                        setTimeout(() => {
                                                            e.target.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                                        }, 300);
                                                    }
                                                }}
                                                className="w-full h-full pl-4 pr-10 py-3 bg-white dark:bg-slate-800 border-2 border-gray-200 dark:border-slate-700 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 text-base font-bold dark:text-white transition-all"
                                                placeholder="0.00"
                                            />
                                            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-400">DT</span>
                                        </div>

                                        {/* Desktop Trash */}
                                        {paiements.length > 1 && (
                                            <button 
                                                onClick={() => removePaiement(p.id)}
                                                className="hidden sm:flex items-center justify-center p-3 text-gray-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-xl transition-colors"
                                            >
                                                <TrashIcon className="w-5 h-5" />
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>

                            {/* Add Payment Button */}
                            {!isSufficient && (
                                <button
                                    onClick={addPaiement}
                                    className="w-full py-4 border-2 border-dashed border-gray-300 dark:border-slate-700 rounded-2xl flex items-center justify-center gap-2 text-gray-500 dark:text-slate-400 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50/50 transition-all font-bold text-sm"
                                >
                                    <PlusIcon className="w-5 h-5" />
                                    Ajouter une autre méthode de paiement
                                </button>
                            )}
                        </div>

                        {/* Validation Summary */}
                        <div className="pt-2 px-1">
                            {totalPaye > resteAReglerInitial + 0.001 && (
                                <div className="mb-4 bg-rose-50 dark:bg-rose-900/20 border-2 border-rose-500 p-4 rounded-xl flex items-center gap-3 animate-shake">
                                    <div className="w-10 h-10 bg-rose-500 text-white rounded-full flex items-center justify-center shrink-0 shadow-lg">
                                        <span className="font-bold text-xl">!</span>
                                    </div>
                                    <div>
                                        <p className="text-sm font-black text-rose-800 dark:text-rose-300 uppercase tracking-tight">Montant non autorisé</p>
                                        <p className="text-xs text-rose-600 dark:text-rose-400 font-bold">Le total saisi ({totalPaye.toLocaleString('fr-FR')} DT) dépasse le reste à payer ({resteAReglerInitial.toLocaleString('fr-FR')} DT).</p>
                                    </div>
                                </div>
                            )}
                            
                            <button
                                onClick={handleConfirm}
                                disabled={totalPaye > resteAReglerInitial + 0.001 || totalPaye <= 0}
                                className={`w-full font-black py-4 rounded-2xl shadow-xl transition-all transform flex items-center justify-center gap-3 ${
                                    totalPaye > resteAReglerInitial + 0.001 || totalPaye <= 0
                                        ? 'bg-gray-300 cursor-not-allowed opacity-50 grayscale'
                                        : 'bg-slate-900 dark:bg-indigo-600 hover:bg-black dark:hover:bg-indigo-700 text-white hover:scale-[1.01] active:scale-[0.99]'
                                }`}
                            >
                                VALIDER {paiements.length > 1 ? `${paiements.length} PAIEMENTS` : 'LE PAIEMENT'}
                            </button>
                            <button
                                onClick={onClose}
                                className="w-full mt-4 text-gray-500 dark:text-slate-500 hover:text-gray-800 dark:hover:text-slate-300 font-bold text-sm py-2 transition-colors uppercase tracking-widest"
                            >
                                Annuler
                            </button>
                        </div>
                    </>
                )}
            </div>
        </Modal>
    );
}
