import React, { useState, useEffect, useCallback, useMemo } from 'react';
import FactureService from '../../services/factureService';
import { getFormattedLivraisonCode } from '../../utils/codeUtils';
import { getClientInfo } from '../../utils/clientInfoUtils';
import SearchBar from '../common/SearchBar';

import Modal from '../common/Modal';
import FilterModal from '../common/FilterModal';
import SmartSearch from '../common/SmartSearch';
import CodeBadge from '../common/CodeBadge';
import FactureModal from '../facture/FactureModal';
import { useAuth } from '../../contexts/AuthContext';
import { DocumentTextIcon } from "@heroicons/react/24/outline";

const FacturesTab = ({ readOnly = false, pointsDeVente = [], hideHeader = false }) => {
    const { user } = useAuth();
    const [factures, setFactures] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Standard Filter & UI states
    const [searchTerm, setSearchTerm] = useState('');
    const [sortOrder, setSortOrder] = useState('desc');
    const [showFilterModal, setShowFilterModal] = useState(false);

    const [filterStatus, setFilterStatus] = useState('all');
    const [filterMethod, setFilterMethod] = useState('all');
    const [minAmount, setMinAmount] = useState('');
    const [maxAmount, setMaxAmount] = useState('');
    const [filterPdv, setFilterPdv] = useState('all');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    
    // Pagination states
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    // Temp states for FilterModal
    const [tempFilterStatus, setTempFilterStatus] = useState('all');
    const [tempFilterMethod, setTempFilterMethod] = useState('all');
    const [tempMinAmount, setTempMinAmount] = useState('');
    const [tempMaxAmount, setTempMaxAmount] = useState('');
    const [tempFilterPdv, setTempFilterPdv] = useState('all');
    const [tempStartDate, setTempStartDate] = useState('');
    const [tempEndDate, setTempEndDate] = useState('');

    const hasActiveFilters = filterStatus !== 'all' || filterMethod !== 'all' || minAmount || maxAmount || filterPdv !== 'all' || startDate || endDate;

    const smartSearchOptions = useMemo(() => {
        return (pointsDeVente || []).map(pdv => ({
            ...pdv,
            displayValue: `${pdv.nom}${pdv.adresse ? ` - ${pdv.adresse}` : ''}`
        }));
    }, [pointsDeVente]);

    // Modal states
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [selectedLivraison, setSelectedLivraison] = useState(null);
    const [paymentData, setPaymentData] = useState({
        methode: 'ESPECES',
        montant: 0,
        commentaire: ''
    });
    const [submitting, setSubmitting] = useState(false);

    // Modification Payment states
    const [showEditModal, setShowEditModal] = useState(false);
    const [targetPaiementId, setTargetPaiementId] = useState(null);
    const [editPaymentData, setEditPaymentData] = useState({
        methode: 'ESPECES',
        montant: 0,
        commentaire: ''
    });

    // Details Modal states
    const [showFactureModal, setShowFactureModal] = useState(false);
    const [selectedFactureId, setSelectedFactureId] = useState(null);

    const isResponsable = user?.role === 'responsable' || user?.role === 'responsableEntrepot';

    const fetchFactures = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await FactureService.getAllFactures();
            setFactures(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error('Erreur chargement factures:', err);
            setError('Impossible de charger les factures.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchFactures();
    }, [fetchFactures]);

    const filteredFactures = useMemo(() => {
        const filtered = factures.filter(item => {
            const clientInfo = getClientInfo(item.commande);
            const searchLower = searchTerm.toLowerCase();

            // Search filter (ID, formatted code or PDV/Client name)
            const formattedCode = getFormattedLivraisonCode(item).toLowerCase();
            const matchesSearch =
                clientInfo.nom.toLowerCase().includes(searchLower) ||
                item._id.toLowerCase().includes(searchLower) ||
                formattedCode.includes(searchLower);

            const isCard = item.commande?.mode_paiement === 'CARTE';
            const effectiveStatus = item.statut === 'ECHEC' ? 'ECHEC' :
                ((item.statut_paiement === 'PAYEE' || isCard) ? 'PAYEE' :
                (item.statut_paiement === 'PARTIELLEMENT_PAYEE' ? 'PARTIELLEMENT_PAYEE' :
                (item.statut === 'EN_ATTENTE' ? 'EN_ATTENTE' : (item.statut_paiement || 'NON_PAYEE'))));

            const matchesStatus = filterStatus === 'all' || effectiveStatus === filterStatus;

            // Method filter
            const methods = isCard ? ['CARTE'] : (item.paiements ? item.paiements.map(p => p.methode) : []);
            const matchesMethod = filterMethod === 'all' || methods.includes(filterMethod);

            // Amount filter
            const total = item.montant_total || 0;
            const matchesMin = minAmount === '' || total >= parseFloat(minAmount);
            const matchesMax = maxAmount === '' || total <= parseFloat(maxAmount);

            // PDV filter
            const matchesPdv = filterPdv === 'all' || item.commande?.pointDeVente?._id === filterPdv;

            // Date filter
            const itemDate = new Date(item.date_creation || item.createdAt);
            const matchesStartDate = !startDate || itemDate >= new Date(startDate);
            let matchesEndDate = true;
            if (endDate) {
                const end = new Date(endDate);
                end.setHours(23, 59, 59, 999);
                matchesEndDate = itemDate <= end;
            }

            return matchesSearch && matchesStatus && matchesMethod && matchesMin && matchesMax && matchesPdv && matchesStartDate && matchesEndDate;
        });

        return filtered.sort((a, b) => {
            const codeA = getFormattedLivraisonCode(a);
            const codeB = getFormattedLivraisonCode(b);
            return sortOrder === 'desc' ? codeB.localeCompare(codeA) : codeA.localeCompare(codeB);
        });
    }, [factures, searchTerm, filterStatus, filterMethod, minAmount, maxAmount, filterPdv, sortOrder, startDate, endDate]);

    // Paginated data
    const totalPages = Math.ceil(filteredFactures.length / itemsPerPage);
    const paginatedFactures = useMemo(() => {
        const start = (currentPage - 1) * itemsPerPage;
        return filteredFactures.slice(start, start + itemsPerPage);
    }, [filteredFactures, currentPage, itemsPerPage]);

    // Reset page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, filterStatus, filterMethod, minAmount, maxAmount, filterPdv, sortOrder, startDate, endDate]);

    const handleOpenFilter = () => {
        setTempFilterStatus(filterStatus);
        setTempFilterMethod(filterMethod);
        setTempMinAmount(minAmount);
        setTempMaxAmount(maxAmount);
        setTempFilterPdv(filterPdv);
        setTempStartDate(startDate);
        setTempEndDate(endDate);
        setShowFilterModal(true);
    };

    const handleApplyFilters = () => {
        setFilterStatus(tempFilterStatus);
        setFilterMethod(tempFilterMethod);
        setMinAmount(tempMinAmount);
        setMaxAmount(tempMaxAmount);
        setFilterPdv(tempFilterPdv);
        setStartDate(tempStartDate);
        setEndDate(tempEndDate);
        setShowFilterModal(false);
    };

    const handleResetFilters = () => {
        setTempFilterStatus('all');
        setTempFilterMethod('all');
        setTempMinAmount('');
        setTempMaxAmount('');
        setTempFilterPdv('all');
        setTempStartDate('');
        setTempEndDate('');
    };

    const [period, setPeriod] = useState('all');

    const handlePeriodChange = (p) => {
        const now = new Date();
        let start = '';
        let end = '';

        if (p === 'today') {
            start = now.toISOString().split('T')[0];
            end = now.toISOString().split('T')[0];
        } else if (p === 'week') {
            const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            start = weekAgo.toISOString().split('T')[0];
            end = now.toISOString().split('T')[0];
        } else if (p === 'month') {
            const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
            start = monthAgo.toISOString().split('T')[0];
            end = now.toISOString().split('T')[0];
        }

        setPeriod(p);
        setStartDate(start);
        setEndDate(end);
        setCurrentPage(1);
    };

    const handleClearAllFilters = () => {
        setSearchTerm('');
        setFilterStatus('all');
        setFilterMethod('all');
        setMinAmount('');
        setMaxAmount('');
        setFilterPdv('all');
        setStartDate('');
        setEndDate('');
        setPeriod('all');
        setCurrentPage(1);
    };

    const handleOpenDetails = (factureId) => {
        setSelectedFactureId(factureId);
        setShowFactureModal(true);
    };

    const handleOpenPaymentModal = (livraison) => {
        const reste = (livraison.montant_total || 0) - (livraison.montant_paye || 0);
        setSelectedLivraison(livraison);
        setPaymentData({
            methode: 'ESPECES',
            montant: reste > 0 ? reste : 0,
            commentaire: ''
        });
        setShowPaymentModal(true);
    };

    const handleCompletePayment = async () => {
        const reste = (selectedLivraison?.montant_total || 0) - (selectedLivraison?.montant_paye || 0);
        if (paymentData.montant > reste + 0.001) {
            alert(`Le montant saisi (${paymentData.montant} DT) ne peut pas dépasser le reste à payer (${reste.toFixed(3)} DT)`);
            return;
        }

        if (paymentData.montant <= 0) {
            alert('Le montant doit être supérieur à 0');
            return;
        }

        setSubmitting(true);
        try {
            await FactureService.completerPaiement(selectedLivraison._id, paymentData);
            setShowPaymentModal(false);
            fetchFactures(); // Refresh list
        } catch (err) {
            console.error('Erreur complément paiement:', err);
            alert('Erreur lors du traitement du paiement: ' + (err.response?.data?.message || err.message));
        } finally {
            setSubmitting(false);
        }
    };

    const handleOpenEditModal = (livraison) => {
        if (!livraison.paiements || livraison.paiements.length === 0) return;

        // On prend le dernier paiement par défaut
        const lastPaiement = livraison.paiements[livraison.paiements.length - 1];
        setSelectedLivraison(livraison);
        setTargetPaiementId(lastPaiement._id);
        setEditPaymentData({
            methode: lastPaiement.methode || 'ESPECES',
            montant: lastPaiement.montant || 0,
            commentaire: ''
        });
        setShowEditModal(true);
    };

    const handleUpdatePayment = async () => {
        // Calculer le nouveau montant payé théorique
        const lastPaiement = selectedLivraison.paiements[selectedLivraison.paiements.length - 1];
        const currentTotalPaye = selectedLivraison.montant_paye || 0;
        const newTotalPaye = currentTotalPaye - (lastPaiement.montant || 0) + Number(editPaymentData.montant);

        if (newTotalPaye > (selectedLivraison.montant_total || 0) + 0.001) {
            alert(`Le nouveau total payé (${newTotalPaye.toFixed(3)} DT) ne peut pas dépasser le montant total (${selectedLivraison.montant_total.toFixed(3)} DT)`);
            return;
        }

        if (editPaymentData.montant <= 0) {
            alert('Le montant doit être supérieur à 0');
            return;
        }

        setSubmitting(true);
        try {
            await FactureService.modifierPaiement(selectedLivraison._id, targetPaiementId, editPaymentData);
            setShowEditModal(false);
            fetchFactures(); // Refresh list
        } catch (err) {
            console.error('Erreur modification paiement:', err);
            alert('Erreur lors de la modification du paiement: ' + (err.response?.data?.message || err.message));
        } finally {
            setSubmitting(false);
        }
    };



    if (loading && factures.length === 0) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
            </div>
        );
    }

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Header Section - Premium Design */}
            {!hideHeader && (
                <div className="relative mb-6 sm:mb-10 p-4 sm:p-7 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/50 shadow-soft overflow-hidden transition-all">
                    {/* Decorative subtle background accents */}
                    <div className="absolute top-0 right-0 -mt-6 -mr-6 h-32 w-32 bg-brand-500/5 dark:bg-brand-400/10 rounded-full blur-3xl"></div>
                    <div className="absolute bottom-0 left-0 -mb-6 -ml-6 h-24 w-24 bg-emerald-500/5 dark:bg-emerald-400/10 rounded-full blur-2xl"></div>
                    
                    <div className="relative flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                        <div className="flex items-center gap-5">
                            <div className="h-14 w-14 bg-brand-50 dark:bg-brand-900/30 rounded-2xl flex items-center justify-center text-brand-600 dark:text-brand-400 border border-brand-100 dark:border-brand-800/50 shadow-sm ring-8 ring-brand-500/5 transition-transform hover:scale-105">
                                <DocumentTextIcon className="w-7 h-7 sm:w-8 sm:h-8" />
                            </div>
                            <div>
                                <h1 className="text-2xl sm:text-3xl md:text-4xl font-display font-bold text-slate-900 dark:text-white tracking-tight leading-tight transition-colors">
                                    Factures & Recouvrement
                                </h1>
                                <p className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 font-black uppercase tracking-[0.2em] mt-1 transition-colors">
                                    Administration Financière
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            )}


            {/* Unified Filters Bar */}
            <div className="bg-white dark:bg-slate-800 p-4 md:p-6 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-soft transition-colors space-y-4">
                <div className="flex flex-col sm:flex-row gap-3">
                    <div className="flex-1">
                        <SearchBar
                            value={searchTerm}
                            onChange={(val) => setSearchTerm(val)}
                            placeholder="Rechercher par client, code ou ID de facture..."
                        />
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <button
                            onClick={() => setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc')}
                            className="flex items-center gap-2 px-4 py-2 text-sm font-bold bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all border border-slate-200 dark:border-slate-800"
                        >
                            <svg className={`w-5 h-5 transition-transform duration-300 ${sortOrder === 'desc' ? '' : 'rotate-180'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12" />
                            </svg>
                            {sortOrder === 'desc' ? 'ID Décroissant' : 'ID Croissant'}
                        </button>

                        <button
                            onClick={handleOpenFilter}
                            className={`flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-xl transition-all border shadow-sm ${hasActiveFilters
                                    ? 'bg-indigo-600 text-white border-indigo-500 hover:bg-indigo-700'
                                    : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-800'
                                }`}
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                            </svg>
                            Filtres
                            {hasActiveFilters && (
                                <span className="ml-1 px-2 py-0.5 text-[10px] bg-white text-indigo-600 rounded-full font-black">
                                    {[filterStatus !== 'all', filterMethod !== 'all', minAmount || maxAmount, filterPdv !== 'all', startDate || endDate].filter(Boolean).length}
                                </span>
                            )}
                        </button>

                        {(hasActiveFilters || searchTerm) && (
                            <button
                                onClick={handleClearAllFilters}
                                className="px-4 py-2 text-sm font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-900/50 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-xl transition-all border border-transparent dark:border-slate-800 flex items-center gap-2"
                            >
                                <span className="text-lg">↺</span>
                                Réinitialiser
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Modal de filtrage intelligent */}
            <FilterModal
                isOpen={showFilterModal}
                onClose={() => setShowFilterModal(false)}
                onApply={handleApplyFilters}
                onReset={handleResetFilters}
                title="Filtrer les factures"
            >
                <div className="space-y-6">
                    {/* Statut Paiement */}
                    <div>
                        <label className="block text-[11px] font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Statut du Paiement</label>
                        <select
                            value={tempFilterStatus}
                            onChange={(e) => setTempFilterStatus(e.target.value)}
                            className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-700 dark:text-white focus:ring-2 focus:ring-indigo-600 outline-none transition-all"
                        >
                            <option value="all">Tous les statuts</option>
                            <option value="PAYEE">Payée</option>
                            <option value="PARTIELLEMENT_PAYEE">Partiel</option>
                            <option value="NON_PAYEE">Non Payée</option>
                            <option value="EN_ATTENTE">Paiement en attente</option>
                            <option value="ECHEC">Échec livraison</option>
                        </select>
                    </div>

                    {/* Point de Vente - Smart Search */}
                    {pointsDeVente && pointsDeVente.length > 0 && (
                        <div>
                            <label className="block text-[11px] font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Point de Vente</label>
                            <SmartSearch
                                value={tempFilterPdv === 'all' ? '' : tempFilterPdv}
                                onChange={(val) => setTempFilterPdv(val || 'all')}
                                options={smartSearchOptions}
                                displayField="displayValue"
                                placeholder="Rechercher un point de vente..."
                                allowCreate={false}
                                className="text-sm"
                            />
                            {tempFilterPdv !== 'all' && (
                                <button
                                    onClick={() => setTempFilterPdv('all')}
                                    className="mt-1.5 text-[10px] text-indigo-600 dark:text-indigo-400 hover:underline font-black uppercase tracking-wider px-1"
                                >
                                    Afficher tous les points de vente
                                </button>
                            )}
                        </div>
                    )}

                    {/* Méthode de Paiement */}
                    <div>
                        <label className="block text-[11px] font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Méthode de Paiement</label>
                        <select
                            value={tempFilterMethod}
                            onChange={(e) => setTempFilterMethod(e.target.value)}
                            className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-700 dark:text-white focus:ring-2 focus:ring-indigo-600 outline-none transition-all"
                        >
                            <option value="all">Toutes les méthodes</option>
                            <option value="ESPECES">Espèces (💶)</option>
                            <option value="CHEQUE">Chèque (✍️)</option>
                            <option value="VIREMENT">Virement (🏦)</option>
                            <option value="CARTE">Carte Stripe (💳)</option>
                        </select>
                    </div>

                    {/* Intervalle de Date */}
                    <div>
                        <label className="block text-[11px] font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Période (Intervalle)</label>
                        <div className="flex items-center gap-3">
                            <div className="flex-1">
                                <input
                                    type="date"
                                    value={tempStartDate}
                                    onChange={(e) => setTempStartDate(e.target.value)}
                                    className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-700 dark:text-white outline-none focus:ring-2 focus:ring-indigo-600 transition-all"
                                />
                            </div>
                            <div className="text-slate-400 font-bold text-xs">au</div>
                            <div className="flex-1">
                                <input
                                    type="date"
                                    value={tempEndDate}
                                    onChange={(e) => setTempEndDate(e.target.value)}
                                    className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-700 dark:text-white outline-none focus:ring-2 focus:ring-indigo-600 transition-all"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Fourchette de Montant */}
                    <div>
                        <label className="block text-[11px] font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Montant Total (DT)</label>
                        <div className="flex items-center gap-3">
                            <div className="relative flex-1">
                                <input
                                    type="number"
                                    placeholder="Min"
                                    value={tempMinAmount}
                                    onChange={(e) => setTempMinAmount(e.target.value)}
                                    className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl pl-3 pr-8 py-2.5 text-xs font-bold text-slate-700 dark:text-white outline-none focus:ring-2 focus:ring-indigo-600 transition-all"
                                />
                                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[9px] font-black text-slate-400">DT</span>
                            </div>
                            <div className="h-[1px] w-4 bg-slate-300 dark:bg-slate-600"></div>
                            <div className="relative flex-1">
                                <input
                                    type="number"
                                    placeholder="Max"
                                    value={tempMaxAmount}
                                    onChange={(e) => setTempMaxAmount(e.target.value)}
                                    className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl pl-3 pr-8 py-2.5 text-xs font-bold text-slate-700 dark:text-white outline-none focus:ring-2 focus:ring-indigo-600 transition-all"
                                />
                                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[9px] font-black text-slate-400">DT</span>
                            </div>
                        </div>
                    </div>
                </div>
            </FilterModal>

            {error && (
                <div className="p-4 bg-red-50 border border-red-100 rounded-xl text-red-700 text-sm flex items-center gap-2">
                    <span className="text-lg">⚠️</span> {error}
                </div>
            )}

            {/* Desktop Table View */}
            <div className="hidden md:block bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-soft overflow-hidden transition-all">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-50/50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-700">
                                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Facture / Livraison</th>
                                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Client / Destinataire</th>
                                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest text-right">Total</th>
                                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest text-right">Payé</th>
                                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Statut</th>
                                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Méthodes</th>
                                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                            {paginatedFactures.length > 0 ? paginatedFactures.map((item) => {
                                const isPending = item.statut === 'EN_ATTENTE';
                                
                                // Calcul dynamique du montant si 0 (pour les proformas/legacy)
                                let displayTotal = item.montant_total || 0;
                                if (displayTotal === 0 && item.lignesLivraison?.length > 0) {
                                    displayTotal = item.lignesLivraison.reduce((acc, ligne) => {
                                        if (ligne.statut_produit === 'ECHEC') return acc;
                                        
                                        // Trouver le prix négocié
                                        const lc = (item.commande?.lignesCommande || []).find(l => {
                                            const pId = l.produit?._id || l.produit;
                                            const lPId = ligne.produit?._id || ligne.produit;
                                            const match = pId?.toString() === lPId?.toString();
                                            if (ligne.lot) {
                                                const lId = l.lot?._id || l.lot;
                                                const lLotId = ligne.lot?._id || ligne.lot;
                                                return match && lId?.toString() === lLotId?.toString();
                                            }
                                            return match;
                                        });
                                        
                                        const price = lc?.prix_unitaire || ligne.produit?.prix_unitaire || ligne.produit?.prix_reference || 0;
                                        const lot = ligne.lot;
                                        const qtePourPrix = lot && lot.quantite_unitaire ? (ligne.quantite / lot.quantite_unitaire) : ligne.quantite;
                                        
                                        return acc + (qtePourPrix * price);
                                    }, 0);
                                }

                                const isCard = item.commande?.mode_paiement === 'CARTE';
                                const status = item.statut === 'ECHEC'
                                    ? FactureService.formatStatut('ECHEC')
                                    : ((item.statut_paiement === 'PAYEE' || isCard)
                                        ? FactureService.formatStatut('PAYEE')
                                        : (item.statut_paiement === 'PARTIELLEMENT_PAYEE'
                                            ? FactureService.formatStatut('PARTIELLEMENT_PAYEE')
                                            : (isPending 
                                                ? { bg: 'bg-indigo-50 dark:bg-indigo-900/20', text: 'text-indigo-600 dark:text-indigo-400', label: 'PAIEMENT EN ATTENTE' }
                                                : FactureService.formatStatut(item.statut_paiement || 'NON_PAYEE'))));
                                
                                const canComplete = item.statut_paiement !== 'PAYEE' && !isCard && !readOnly && isResponsable;

                                return (
                                    <tr key={item._id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors group">
                                        <td className="px-6 py-4">
                                            <div className="flex flex-col gap-1">
                                                <CodeBadge item={item} type="LIV" size="xs" />
                                                <span className="text-[10px] text-slate-400 uppercase font-bold tracking-tighter ml-1">
                                                    {item.statut === 'EN_ATTENTE'
                                                        ? `Créée le ${new Date(item.date_creation || item.createdAt).toLocaleDateString()}`
                                                        : `Livrée le ${new Date(item.date_livraison || item.date_creation).toLocaleDateString()}`
                                                    }
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            {(() => {
                                                const info = getClientInfo(item.commande);
                                                return (
                                                    <div className="flex flex-col">
                                                        <span className="font-bold text-slate-900 dark:text-white text-sm">
                                                            {info.nom}
                                                        </span>
                                                        <span className="text-[10px] text-slate-500 truncate max-w-[150px]">
                                                            {info.adresse || info.label}
                                                        </span>
                                                    </div>
                                                );
                                            })()}
                                        </td>
                                        <td className="px-6 py-4 text-right font-black text-slate-900 dark:text-white">
                                            {FactureService.formatMontant(displayTotal)}
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <span className={`font-bold ${(item.statut_paiement === 'PAYEE' || isCard) ? 'text-emerald-600' : 'text-amber-600'}`}>
                                                {FactureService.formatMontant(isCard ? displayTotal : item.montant_paye)}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border shadow-sm ${status.bg} ${status.text} border-current/10`}>
                                                <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse"></span>
                                                {status.label}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex flex-wrap gap-1.5">
                                                {(item.paiements && item.paiements.length > 0) || isCard ? (
                                                    [...new Set(isCard ? ['CARTE'] : item.paiements.map(p => p.methode))].map(m => {
                                                        const config = {
                                                            'ESPECES': { icon: '💶', bg: 'bg-emerald-50 dark:bg-emerald-900/20', text: 'text-emerald-700 dark:text-emerald-400', label: 'Espèces' },
                                                            'CHEQUE': { icon: '✍️', bg: 'bg-indigo-50 dark:bg-indigo-900/20', text: 'text-indigo-700 dark:text-indigo-400', label: 'Chèque' },
                                                            'VIREMENT': { icon: '🏦', bg: 'bg-blue-50 dark:bg-blue-900/20', text: 'text-blue-700 dark:text-blue-400', label: 'Virement' },
                                                            'CARTE': { icon: '💳', bg: 'bg-purple-50 dark:bg-purple-950/20', text: 'text-purple-700 dark:text-purple-400', label: 'Carte' }
                                                        }[m] || { icon: '💰', bg: 'bg-slate-50', text: 'text-slate-700', label: m };

                                                        return (
                                                            <span key={m} className={`flex items-center gap-1 inline-flex px-2 py-0.5 rounded-lg border border-current/10 ${config.bg} ${config.text} text-[10px] font-black uppercase tracking-tighter shadow-sm`} title={config.label}>
                                                                <span>{config.icon}</span>
                                                                <span className="hidden sm:inline">{config.label}</span>
                                                            </span>
                                                        );
                                                    })
                                                ) : (
                                                    <span className="text-[10px] text-slate-400 font-bold italic tracking-wider opacity-60">AUCUN PAIEMENT</span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <button
                                                    onClick={() => handleOpenDetails(item._id)}
                                                    className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-[11px] font-black rounded-lg transition-all uppercase tracking-wider border border-slate-200 dark:border-slate-600"
                                                    title="Voir les détails"
                                                >
                                                    Détails
                                                </button>
                                                {item.paiements && item.paiements.length > 0 && !isCard && isResponsable && !readOnly && (
                                                    <button
                                                        onClick={() => handleOpenEditModal(item)}
                                                        className="px-3 py-1.5 bg-amber-50 dark:bg-amber-900/20 hover:bg-amber-100 dark:hover:bg-amber-900/40 text-amber-700 dark:text-amber-400 text-[11px] font-black rounded-lg transition-all uppercase tracking-wider border border-amber-200 dark:border-amber-800/50"
                                                        title="Modifier le dernier paiement"
                                                    >
                                                        Modifier
                                                    </button>
                                                )}
                                                {canComplete && (
                                                    <button
                                                        onClick={() => handleOpenPaymentModal(item)}
                                                        className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-black rounded-lg shadow-sm hover:shadow-md transition-all uppercase tracking-wider"
                                                    >
                                                        Régler
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            }) : (
                                <tr>
                                    <td colSpan="7" className="px-6 py-12 text-center text-slate-400">
                                        <div className="text-4xl mb-3 opacity-20">📂</div>
                                        <p className="font-medium">Aucune facture trouvée</p>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination Controls */}
                {totalPages > 1 && (
                    <div className="px-6 py-4 bg-slate-50 dark:bg-slate-900/50 border-t border-slate-100 dark:border-slate-700 flex flex-col sm:flex-row items-center justify-between gap-4">
                        <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                            Affichage de <span className="text-slate-900 dark:text-white">{(currentPage - 1) * itemsPerPage + 1}</span> à <span className="text-slate-900 dark:text-white">{Math.min(currentPage * itemsPerPage, filteredFactures.length)}</span> sur <span className="text-slate-900 dark:text-white">{filteredFactures.length}</span> factures
                        </p>
                        
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                                disabled={currentPage === 1}
                                className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 transition-all"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                                </svg>
                            </button>
                            
                            <div className="flex items-center gap-1">
                                {[...Array(totalPages)].map((_, i) => {
                                    const pageNum = i + 1;
                                    // Show first, last, and pages around current
                                    if (
                                        pageNum === 1 || 
                                        pageNum === totalPages || 
                                        (pageNum >= currentPage - 1 && pageNum <= currentPage + 1)
                                    ) {
                                        return (
                                            <button
                                                key={pageNum}
                                                onClick={() => setCurrentPage(pageNum)}
                                                className={`w-10 h-10 rounded-xl text-xs font-black transition-all ${
                                                    currentPage === pageNum
                                                        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                                                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                                                }`}
                                            >
                                                {pageNum}
                                            </button>
                                        );
                                    } else if (
                                        (pageNum === currentPage - 2 && pageNum > 1) ||
                                        (pageNum === currentPage + 2 && pageNum < totalPages)
                                    ) {
                                        return <span key={pageNum} className="px-1 text-slate-400">...</span>;
                                    }
                                    return null;
                                })}
                            </div>

                            <button
                                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                                disabled={currentPage === totalPages}
                                className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 transition-all"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                </svg>
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Mobile Card View */}
            <div className="md:hidden space-y-4">
                {paginatedFactures.length > 0 ? paginatedFactures.map((item) => {
                    const isPending = item.statut === 'EN_ATTENTE';
                    
                    // Calcul dynamique du montant si 0
                    let displayTotal = item.montant_total || 0;
                    if (displayTotal === 0 && item.lignesLivraison?.length > 0) {
                        displayTotal = item.lignesLivraison.reduce((acc, ligne) => {
                            if (ligne.statut_produit === 'ECHEC') return acc;
                            const lc = (item.commande?.lignesCommande || []).find(l => {
                                const pId = l.produit?._id || l.produit;
                                const lPId = ligne.produit?._id || ligne.produit;
                                const match = pId?.toString() === lPId?.toString();
                                if (ligne.lot) {
                                    const lId = l.lot?._id || l.lot;
                                    const lLotId = ligne.lot?._id || ligne.lot;
                                    return match && lId?.toString() === lLotId?.toString();
                                }
                                return match;
                            });
                            const price = lc?.prix_unitaire || ligne.produit?.prix_unitaire || ligne.produit?.prix_reference || 0;
                            const lot = ligne.lot;
                            const qtePourPrix = lot && lot.quantite_unitaire ? (ligne.quantite / lot.quantite_unitaire) : ligne.quantite;
                            return acc + (qtePourPrix * price);
                        }, 0);
                    }

                    const isCard = item.commande?.mode_paiement === 'CARTE';
                    const status = item.statut === 'ECHEC'
                        ? FactureService.formatStatut('ECHEC')
                        : ((item.statut_paiement === 'PAYEE' || isCard)
                            ? FactureService.formatStatut('PAYEE')
                            : (isPending 
                                ? { bg: 'bg-indigo-50 dark:bg-indigo-900/20', text: 'text-indigo-600 dark:text-indigo-400', label: 'PAIEMENT EN ATTENTE' }
                                : FactureService.formatStatut(item.statut_paiement || 'NON_PAYEE')));
                    
                    const canComplete = item.statut_paiement !== 'PAYEE' && !isCard && !readOnly && isResponsable;

                    return (
                        <div key={item._id} className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 shadow-sm active:scale-[0.99] transition-all">
                            <div className="flex justify-between items-start mb-3">
                                <div className="flex flex-col gap-1">
                                    <CodeBadge item={item} type="LIV" size="xs" />
                                    <span className="text-[10px] text-slate-400 uppercase font-bold tracking-tighter">
                                        {item.statut === 'EN_ATTENTE'
                                            ? `Créée le ${new Date(item.date_creation || item.createdAt).toLocaleDateString()}`
                                            : `Livrée le ${new Date(item.date_livraison || item.date_creation).toLocaleDateString()}`
                                        }
                                    </span>
                                </div>
                                <span className={`inline-flex px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border shadow-sm ${status.bg} ${status.text} border-current/10`}>
                                    {status.label}
                                </span>
                            </div>

                            <div className="mb-4">
                                {(() => {
                                    const info = getClientInfo(item.commande);
                                    return (
                                        <>
                                            <h4 className="font-bold text-slate-900 dark:text-white text-sm line-clamp-1">
                                                {info.nom}
                                            </h4>
                                            <p className="text-[10px] text-slate-500 truncate">
                                                {info.adresse || info.label}
                                            </p>
                                        </>
                                    );
                                })()}
                            </div>

                            <div className="grid grid-cols-2 gap-4 py-3 border-y border-slate-50 dark:border-slate-700/50 mb-4">
                                <div className="flex flex-col">
                                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-0.5">Total</span>
                                    <span className="font-black text-slate-900 dark:text-white text-sm">
                                        {FactureService.formatMontant(displayTotal)}
                                    </span>
                                </div>
                                <div className="flex flex-col text-right">
                                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-0.5">Payé</span>
                                    <span className={`font-black text-sm ${(item.statut_paiement === 'PAYEE' || isCard) ? 'text-emerald-600' : 'text-amber-600'}`}>
                                        {FactureService.formatMontant(isCard ? displayTotal : item.montant_paye)}
                                    </span>
                                </div>
                            </div>

                            <div className="flex flex-wrap gap-1.5 mb-4">
                                {(item.paiements && item.paiements.length > 0) || isCard ? (
                                    [...new Set(isCard ? ['CARTE'] : item.paiements.map(p => p.methode))].map(m => {
                                        const config = {
                                            'ESPECES': { icon: '💶', bg: 'bg-emerald-50 dark:bg-emerald-900/20', text: 'text-emerald-700 dark:text-emerald-400', label: 'Espèces' },
                                            'CHEQUE': { icon: '✍️', bg: 'bg-indigo-50 dark:bg-indigo-900/20', text: 'text-indigo-700 dark:text-indigo-400', label: 'Chèque' },
                                            'VIREMENT': { icon: '🏦', bg: 'bg-blue-50 dark:bg-blue-900/20', text: 'text-blue-700 dark:text-blue-400', label: 'Virement' },
                                            'CARTE': { icon: '💳', bg: 'bg-purple-50 dark:bg-purple-950/20', text: 'text-purple-700 dark:text-purple-400', label: 'Carte' }
                                        }[m] || { icon: '💰', bg: 'bg-slate-50', text: 'text-slate-700', label: m };

                                        return (
                                            <span key={m} className={`flex items-center gap-1 px-2 py-0.5 rounded-lg border border-current/10 ${config.bg} ${config.text} text-[10px] font-black uppercase tracking-tighter shadow-sm`}>
                                                <span>{config.icon}</span>
                                                <span>{config.label}</span>
                                            </span>
                                        );
                                    })
                                ) : (
                                    <span className="text-[9px] text-slate-400 font-bold italic tracking-wider opacity-60">AUCUN PAIEMENT</span>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    onClick={() => handleOpenDetails(item._id)}
                                    className="px-3 py-2 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 text-[10px] font-black rounded-xl transition-all uppercase tracking-wider border border-slate-200 dark:border-slate-600"
                                >
                                    Détails
                                </button>
                                {canComplete ? (
                                    <button
                                        onClick={() => handleOpenPaymentModal(item)}
                                        className="px-3 py-2 bg-indigo-600 text-white text-[10px] font-black rounded-xl shadow-sm transition-all uppercase tracking-wider"
                                    >
                                        Régler
                                    </button>
                                ) : item.paiements && item.paiements.length > 0 && isResponsable && !readOnly ? (
                                    <button
                                        onClick={() => handleOpenEditModal(item)}
                                        className="px-3 py-2 bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 text-[10px] font-black rounded-xl border border-amber-200 dark:border-amber-800/50 transition-all uppercase tracking-wider"
                                    >
                                        Modifier
                                    </button>
                                ) : (
                                    <div className="px-3 py-2 bg-slate-50 dark:bg-slate-800 text-slate-400 text-[10px] font-bold rounded-xl text-center flex items-center justify-center italic opacity-50">
                                        Terminé
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                }) : (
                    <div className="py-12 text-center text-slate-400 bg-white dark:bg-slate-800 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700">
                        <div className="text-4xl mb-3 opacity-20">📂</div>
                        <p className="font-medium text-sm">Aucune facture trouvée</p>
                    </div>
                )}
            </div>

            {/* Payment Modal */}
            <Modal
                isOpen={showPaymentModal}
                onClose={() => !submitting && setShowPaymentModal(false)}
                title={
                    selectedLivraison?.statut_paiement === 'PAYEE' && selectedLivraison?.statut !== 'LIVREE'
                        ? "Statut du Paiement"
                        : "Compléter le Paiement"
                }
            >
                {/* CAS : Paiement en avance — facture déjà payée ou reste à 0 mais pas encore livrée */}
                {(selectedLivraison?.statut_paiement === 'PAYEE' || (selectedLivraison?.montant_total > 0 && selectedLivraison?.montant_total <= (selectedLivraison?.montant_paye || 0))) && selectedLivraison?.statut !== 'LIVREE' ? (
                    <div className="space-y-5 p-1">
                        {/* Bannière principale */}
                        <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl p-6 text-white shadow-lg text-center">
                            <div className="text-5xl mb-3">✅</div>
                            <h3 className="text-xl font-black uppercase tracking-widest mb-1">Facture Déjà Réglée</h3>
                            <p className="text-emerald-100 text-sm font-medium">Cette commande a été payée en avance</p>
                        </div>

                        {/* Détails */}
                        <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
                            <div className="flex items-center justify-between px-5 py-3">
                                <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Montant Total</span>
                                <span className="font-black text-slate-900 dark:text-white">{FactureService.formatMontant(selectedLivraison?.montant_total)}</span>
                            </div>
                            <div className="flex items-center justify-between px-5 py-3">
                                <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Montant Payé</span>
                                <span className="font-black text-emerald-600">{FactureService.formatMontant(selectedLivraison?.montant_paye)}</span>
                            </div>
                            <div className="flex items-center justify-between px-5 py-3">
                                <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Client</span>
                                <span className="font-bold text-slate-700 dark:text-slate-300">{selectedLivraison?.commande?.pointDeVente?.nom || '—'}</span>
                            </div>
                            <div className="flex items-center justify-between px-5 py-3">
                                <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Statut Livraison</span>
                                <span className="px-2 py-0.5 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 text-[10px] font-black uppercase rounded-full border border-amber-200 dark:border-amber-800">
                                    {selectedLivraison?.statut === 'EN_COURS' ? 'En cours de livraison' : 'En attente de livraison'}
                                </span>
                            </div>
                        </div>

                        <div className="bg-amber-50 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-800/50 rounded-xl px-4 py-3 flex items-start gap-3">
                            <span className="text-amber-500 text-lg shrink-0">ℹ️</span>
                            <p className="text-xs text-amber-700 dark:text-amber-300 font-medium leading-relaxed">
                                Le paiement a été enregistré avant la livraison. Le chauffeur n'a rien à encaisser lors de la remise des marchandises.
                            </p>
                        </div>

                        <button
                            onClick={() => setShowPaymentModal(false)}
                            className="w-full py-3 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-black rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-all text-sm uppercase tracking-widest"
                        >
                            Fermer
                        </button>
                    </div>
                ) : (
                <div className="space-y-6 p-1">
                    <div className="bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl p-4 flex flex-col gap-1 items-center justify-center">
                        <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Reste à payer</span>
                        <span className="text-3xl font-black text-indigo-600">
                            {FactureService.formatMontant((selectedLivraison?.montant_total || 0) - (selectedLivraison?.montant_paye || 0))}
                        </span>
                    </div>

                    <div className="space-y-4">
                        <div>
                            <label className="block text-[11px] font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Méthode de Paiement</label>
                            <div className="grid grid-cols-3 gap-3">
                                {[
                                    { id: 'ESPECES', label: 'Espèces', icon: '💶' },
                                    { id: 'CHEQUE', label: 'Chèque', icon: '✍️' },
                                    { id: 'VIREMENT', label: 'Virement', icon: '🏦' }
                                ].map(method => (
                                    <button
                                        key={method.id}
                                        onClick={() => setPaymentData({ ...paymentData, methode: method.id })}
                                        className={`flex flex-col items-center justify-center p-3 rounded-xl border-2 transition-all ${paymentData.methode === method.id
                                                ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700'
                                                : 'border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-400 hover:border-slate-200'
                                            }`}
                                    >
                                        <span className="text-2xl mb-1">{method.icon}</span>
                                        <span className="text-[10px] font-black uppercase tracking-tight">{method.label}</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div>
                            <label className="block text-[11px] font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Montant Reçu</label>
                            <div className="relative">
                                <input
                                    type="number"
                                    value={paymentData.montant}
                                    onChange={(e) => setPaymentData({ ...paymentData, montant: e.target.value })}
                                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 text-lg font-black text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-600 outline-none transition-all"
                                    placeholder="0.000"
                                    step="0.001"
                                />
                                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-black text-slate-400">DT</span>
                            </div>
                        </div>

                        <div>
                            <label className="block text-[11px] font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Commentaire (Audit)</label>
                            <textarea
                                value={paymentData.commentaire}
                                onChange={(e) => setPaymentData({ ...paymentData, commentaire: e.target.value })}
                                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-indigo-600 outline-none transition-all resize-none"
                                placeholder="Note pour la traçabilité..."
                                rows="3"
                            ></textarea>
                        </div>
                    </div>

                    <div className="flex gap-3 pt-2">
                        <button
                            onClick={() => setShowPaymentModal(false)}
                            disabled={submitting}
                            className="flex-1 py-3 bg-slate-100 dark:bg-slate-800 text-slate-600 font-bold rounded-xl hover:bg-slate-200 transition-all text-sm uppercase tracking-widest"
                        >
                            Annuler
                        </button>
                        <button
                            onClick={handleCompletePayment}
                            disabled={submitting}
                            className="flex-[2] py-3 bg-indigo-600 text-white font-black rounded-xl hover:bg-indigo-700 shadow-lg shadow-indigo-600/20 transition-all text-sm uppercase tracking-widest disabled:opacity-50"
                        >
                            {submitting ? 'Traitement...' : 'Confirmer le Paiement'}
                        </button>
                    </div>
                </div>
                )}
            </Modal>

            {/* Modal de Modification du Paiement */}
            <Modal
                isOpen={showEditModal}
                onClose={() => !submitting && setShowEditModal(false)}
                title="Modifier le Paiement"
            >
                <div className="space-y-6 p-1">
                    <div className="bg-amber-50 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-800/50 rounded-xl p-4 flex flex-col items-center justify-center">
                        <span className="text-[10px] font-black text-amber-600 dark:text-amber-400 uppercase tracking-widest mb-1">Information</span>
                        <p className="text-xs text-amber-700 dark:text-amber-300 text-center font-medium leading-relaxed">
                            Vous modifiez le paiement le plus récent pour cette facture. <br />
                            Total attendu: <span className="font-bold">{FactureService.formatMontant(selectedLivraison?.montant_total)}</span>
                        </p>
                    </div>

                    <div className="space-y-4">
                        <div>
                            <label className="block text-[11px] font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Méthode de Paiement</label>
                            <div className="grid grid-cols-3 gap-3">
                                {[
                                    { id: 'ESPECES', label: 'Espèces', icon: '💶' },
                                    { id: 'CHEQUE', label: 'Chèque', icon: '✍️' },
                                    { id: 'VIREMENT', label: 'Virement', icon: '🏦' }
                                ].map(method => (
                                    <button
                                        key={method.id}
                                        onClick={() => setEditPaymentData({ ...editPaymentData, methode: method.id })}
                                        className={`flex flex-col items-center justify-center p-3 rounded-xl border-2 transition-all ${editPaymentData.methode === method.id
                                                ? 'border-amber-500 bg-amber-50 dark:bg-amber-900/20 text-amber-700'
                                                : 'border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-400 hover:border-slate-200'
                                            }`}
                                    >
                                        <span className="text-2xl mb-1">{method.icon}</span>
                                        <span className="text-[10px] font-black uppercase tracking-tight">{method.label}</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div>
                            <label className="block text-[11px] font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Montant Payé</label>
                            <div className="relative">
                                <input
                                    type="number"
                                    value={editPaymentData.montant}
                                    onChange={(e) => setEditPaymentData({ ...editPaymentData, montant: e.target.value })}
                                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 text-lg font-black text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 outline-none transition-all"
                                    placeholder="0.000"
                                    step="0.001"
                                />
                                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-black text-slate-400">DT</span>
                            </div>
                        </div>

                        <div>
                            <label className="block text-[11px] font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Raison de la modification</label>
                            <textarea
                                value={editPaymentData.commentaire}
                                onChange={(e) => setEditPaymentData({ ...editPaymentData, commentaire: e.target.value })}
                                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-amber-500 outline-none transition-all resize-none"
                                placeholder="Indiquez pourquoi vous modifiez ce paiement..."
                                rows="2"
                            ></textarea>
                        </div>
                    </div>

                    <div className="flex gap-3 pt-2">
                        <button
                            onClick={() => setShowEditModal(false)}
                            disabled={submitting}
                            className="flex-1 py-3 bg-slate-100 dark:bg-slate-800 text-slate-600 font-bold rounded-xl hover:bg-slate-200 transition-all text-sm uppercase tracking-widest"
                        >
                            Annuler
                        </button>
                        <button
                            onClick={handleUpdatePayment}
                            disabled={submitting}
                            className="flex-[2] py-3 bg-amber-600 text-white font-black rounded-xl hover:bg-amber-700 shadow-lg shadow-amber-600/20 transition-all text-sm uppercase tracking-widest disabled:opacity-50"
                        >
                            {submitting ? 'Mise à jour...' : 'Confirmer Modification'}
                        </button>
                    </div>
                </div>
            </Modal>

            {/* Invoice Details Modal */}
            <FactureModal
                isOpen={showFactureModal}
                onClose={() => setShowFactureModal(false)}
                factureId={selectedFactureId}
            />
        </div>
    );
};

export default FacturesTab;