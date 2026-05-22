import React, { useState, useEffect } from 'react';
import codePromoService from '../../services/codePromoService';
import { 
    TagIcon, 
    PlusIcon, 
    TrashIcon, 
    PencilSquareIcon,
    CalendarIcon,
    UserGroupIcon,
    ArrowPathIcon
} from '@heroicons/react/24/outline';

import Modal from '../common/Modal';

const CodePromoManagement = ({ showMessage, readOnly = false }) => {
    const [codes, setCodes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showAddModal, setShowAddModal] = useState(false);
    const [editingCode, setEditingCode] = useState(null);
    const [formData, setFormData] = useState({
        code: '',
        description: '',
        type: 'PERCENTAGE',
        valeur: '',
        montantMinimum: 0,
        montantMaxReduction: '',
        maxUtilisations: '',
        utilisationParClient: 1,
        dateDebut: '',
        dateFin: '',
        actif: true
    });

    const fetchCodes = React.useCallback(async () => {
        setLoading(true);
        try {
            const data = await codePromoService.getAll();
            setCodes(data);
        } catch (err) {
            showMessage("❌ Erreur lors du chargement des codes promo");
        } finally {
            setLoading(false);
        }
    }, [showMessage]);

    useEffect(() => {
        fetchCodes();
    }, [fetchCodes]);

    const handleOpenAddModal = () => {
        setEditingCode(null);
        setFormData({
            code: '',
            description: '',
            type: 'PERCENTAGE',
            valeur: '',
            montantMinimum: 0,
            montantMaxReduction: '',
            maxUtilisations: '',
            utilisationParClient: 1,
            dateDebut: '',
            dateFin: '',
            actif: true
        });
        setShowAddModal(true);
    };

    const handleOpenEditModal = (code) => {
        setEditingCode(code);
        setFormData({
            ...code,
            dateDebut: code.dateDebut ? new Date(code.dateDebut).toISOString().slice(0, 16) : '',
            dateFin: code.dateFin ? new Date(code.dateFin).toISOString().slice(0, 16) : '',
            valeur: code.valeur || '',
            montantMaxReduction: code.montantMaxReduction || '',
            maxUtilisations: code.maxUtilisations || ''
        });
        setShowAddModal(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editingCode) {
                await codePromoService.update(editingCode._id, formData);
                showMessage("✅ Code promo modifié avec succès");
            } else {
                await codePromoService.create(formData);
                showMessage("✅ Code promo créé avec succès");
            }
            setShowAddModal(false);
            fetchCodes();
        } catch (err) {
            showMessage("❌ " + (err.response?.data?.message || "Erreur lors de l'enregistrement"));
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Êtes-vous sûr de vouloir supprimer ce code promo ?")) return;
        try {
            await codePromoService.delete(id);
            showMessage("✅ Code promo supprimé");
            fetchCodes();
        } catch (err) {
            showMessage("❌ Erreur lors de la suppression");
        }
    };

    const toggleActif = async (code) => {
        try {
            await codePromoService.update(code._id, { actif: !code.actif });
            showMessage(`✅ Code promo ${!code.actif ? 'activé' : 'désactivé'}`);
            fetchCodes();
        } catch (err) {
            showMessage("❌ Erreur lors du basculement du statut");
        }
    };

    if (loading && codes.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center p-20 space-y-4">
                <ArrowPathIcon className="w-12 h-12 text-blue-500 animate-spin" />
                <p className="text-gray-500 font-bold">Chargement des codes promo...</p>
            </div>
        );
    }

    return (
        <div className="p-6 max-w-7xl mx-auto">
            {/* Header Section - Premium Design */}
            <div className="relative mb-4 sm:mb-8 p-4 sm:p-6 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/50 shadow-soft overflow-hidden transition-all">
                {/* Decorative subtle background accents */}
                <div className="absolute top-0 right-0 -mt-6 -mr-6 h-32 w-32 bg-blue-500/5 dark:bg-blue-400/10 rounded-full blur-3xl"></div>
                <div className="absolute bottom-0 left-0 -mb-6 -ml-6 h-24 w-24 bg-indigo-500/5 dark:bg-indigo-400/10 rounded-full blur-2xl"></div>
                
                <div className="relative flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div className="space-y-1">
                        <h2 className="text-xl sm:text-2xl md:text-3xl font-display font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-3">
                            <TagIcon className="w-6 h-6 sm:w-8 sm:h-8 text-blue-600 drop-shadow-sm" />
                            Gestion des Codes Promo
                        </h2>
                        <p className="text-[10px] sm:text-sm text-slate-500 dark:text-slate-400 font-medium transition-colors max-w-2xl leading-relaxed">
                            Créez et gérez les remises pour vos clients particuliers. Dynamisez vos ventes avec des codes promotionnels ciblés.
                        </p>
                    </div>
                    {!readOnly && (
                        <button 
                            onClick={handleOpenAddModal}
                            className="w-full md:w-auto flex items-center justify-center gap-2 bg-brand-600 hover:bg-brand-700 text-white px-6 py-3 rounded-xl font-bold transition-all shadow-lg shadow-brand-200 dark:shadow-none active:scale-95"
                        >
                            <PlusIcon className="w-6 h-6" />
                            Nouveau Code
                        </button>
                    )}
                </div>
            </div>

            {/* Grid of Codes */}
            {codes.length === 0 ? (
                <div className="bg-white dark:bg-slate-800 rounded-3xl p-20 border-2 border-dashed border-gray-200 dark:border-slate-700/50 flex flex-col items-center justify-center text-center">
                    <div className="w-20 h-20 bg-gray-50 dark:bg-slate-700 rounded-2xl flex items-center justify-center text-gray-300 dark:text-slate-600 mb-6">
                        <TagIcon className="w-12 h-12" />
                    </div>
                    <h3 className="text-xl font-black text-gray-900 dark:text-white mb-2">Aucun code promo</h3>
                    <p className="text-gray-500 dark:text-slate-400 max-w-xs font-medium">Commencez par créer votre premier code promo pour attirer plus de clients.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {codes.map(code => (
                        <div key={code._id} className={`bg-white dark:bg-slate-800 rounded-3xl border-2 transition-all overflow-hidden ${code.actif ? 'border-gray-100 dark:border-slate-700/50 shadow-sm hover:shadow-xl hover:border-blue-100 dark:hover:border-blue-900/30' : 'border-gray-50 dark:border-slate-800/50 opacity-70 grayscale'}`}>
                            {/* Ticket Top */}
                            <div className={`p-6 ${code.actif ? 'bg-blue-50/50 dark:bg-blue-900/20' : 'bg-gray-100 dark:bg-slate-700/50'}`}>
                                <div className="flex justify-between items-start mb-4">
                                    <div className="px-3 py-1 bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-blue-100 dark:border-blue-900/50">
                                        <span className="text-lg font-black text-blue-700 dark:text-blue-400 tracking-wider">{code.code}</span>
                                    </div>
                                    <span 
                                        onClick={() => !readOnly && toggleActif(code)}
                                        className={`px-2 py-1 rounded-md text-[10px] font-black uppercase tracking-widest transition-colors ${!readOnly ? 'cursor-pointer' : ''} ${code.actif ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 hover:bg-green-200 dark:hover:bg-green-900/50' : 'bg-gray-200 dark:bg-slate-600 text-gray-600 dark:text-slate-400 hover:bg-gray-300 dark:hover:bg-slate-500'}`}
                                    >
                                        {code.actif ? 'Actif' : 'Inactif'}
                                    </span>
                                </div>
                                <h3 className="text-2xl font-black text-gray-900 dark:text-white">
                                    {code.type === 'PERCENTAGE' ? `-${code.valeur}%` : `-${code.valeur.toFixed(3)} DT`}
                                </h3>
                                <p className="text-sm font-bold text-gray-500 dark:text-slate-400 mt-1 line-clamp-1">{code.description || 'Aucune description'}</p>
                            </div>

                            {/* Ticket Details */}
                            <div className="p-6 space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="flex items-center gap-2">
                                        <CalendarIcon className="w-4 h-4 text-gray-400 dark:text-slate-500" />
                                        <div className="flex flex-col">
                                            <span className="text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase leading-none mb-1">Validité</span>
                                            <span className="text-[11px] font-bold text-gray-700 dark:text-slate-300">{new Date(code.dateFin).toLocaleDateString()}</span>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <UserGroupIcon className="w-4 h-4 text-gray-400 dark:text-slate-500" />
                                        <div className="flex flex-col">
                                            <span className="text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase leading-none mb-1">Usages</span>
                                            <span className="text-[11px] font-bold text-gray-700 dark:text-slate-300">{code.utilisationsActuelles} / {code.maxUtilisations || '∞'}</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="pt-4 border-t border-gray-50 dark:border-slate-700 flex items-center justify-between">
                                    {!readOnly && (
                                        <div className="flex items-center gap-2">
                                            <button 
                                                onClick={() => handleOpenEditModal(code)}
                                                className="p-2 text-gray-400 dark:text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                                                title="Modifier"
                                            >
                                                <PencilSquareIcon className="w-5 h-5" />
                                            </button>
                                            <button 
                                                onClick={() => handleDelete(code._id)}
                                                className="p-2 text-gray-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                                                title="Supprimer"
                                            >
                                                <TrashIcon className="w-5 h-5" />
                                            </button>
                                        </div>
                                    )}
                                    
                                    <div className="text-right">
                                        <span className="text-[9px] font-black text-gray-400 dark:text-slate-500 uppercase block">Min. Achat</span>
                                        <span className="text-xs font-bold text-gray-700 dark:text-slate-300">{code.montantMinimum.toFixed(3)} DT</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Add/Edit Modal */}
            <Modal
                isOpen={showAddModal}
                onClose={() => setShowAddModal(false)}
                title={editingCode ? "Modifier le Code Promo" : "Nouveau Code Promo"}
                size="lg"
            >
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Code Input */}
                        <div className="md:col-span-2">
                            <label className="block text-sm font-black text-gray-700 dark:text-white uppercase mb-2">Code (ex: BIENVENUE20)</label>
                            <input 
                                type="text"
                                required
                                value={formData.code}
                                onChange={(e) => setFormData({...formData, code: e.target.value.toUpperCase()})}
                                className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-800 border-2 border-gray-100 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-0 font-black text-blue-900 dark:text-white uppercase transition-all"
                            />
                        </div>

                        {/* Description */}
                        <div className="md:col-span-2">
                            <label className="block text-sm font-black text-gray-700 dark:text-white uppercase mb-2">Description</label>
                            <input 
                                type="text"
                                value={formData.description}
                                onChange={(e) => setFormData({...formData, description: e.target.value})}
                                className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-800 border-2 border-gray-100 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-0 font-bold text-gray-700 dark:text-white transition-all"
                                placeholder="Offre de bienvenue pour les nouveaux clients"
                            />
                        </div>

                        {/* Type Selection */}
                        <div>
                            <label className="block text-sm font-black text-gray-700 dark:text-white uppercase mb-2">Type de remise</label>
                            <select 
                                value={formData.type}
                                onChange={(e) => setFormData({...formData, type: e.target.value})}
                                className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-800 border-2 border-gray-100 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-0 font-bold text-gray-700 dark:text-white transition-all appearance-none"
                            >
                                <option value="PERCENTAGE">Pourcentage (%)</option>
                                <option value="FIXED">Montant Fixe (DT)</option>
                            </select>
                        </div>

                        {/* Valeur */}
                        <div>
                            <label className="block text-sm font-black text-gray-700 dark:text-white uppercase mb-2">Valeur de la remise</label>
                            <div className="relative">
                                <input 
                                    type="number"
                                    required
                                    step="0.001"
                                    value={formData.valeur}
                                    onChange={(e) => setFormData({...formData, valeur: e.target.value})}
                                    className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-800 border-2 border-gray-100 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-0 font-black text-gray-700 dark:text-white transition-all"
                                />
                                <span className="absolute right-4 top-3.5 font-black text-gray-400 dark:text-slate-500">
                                    {formData.type === 'PERCENTAGE' ? '%' : 'DT'}
                                </span>
                            </div>
                        </div>

                        {/* Montant Minimum */}
                        <div>
                            <label className="block text-sm font-black text-gray-700 dark:text-white uppercase mb-2">Achat Minimum (DT)</label>
                            <input 
                                type="number"
                                step="0.001"
                                value={formData.montantMinimum}
                                onChange={(e) => setFormData({...formData, montantMinimum: e.target.value})}
                                className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-800 border-2 border-gray-100 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-0 font-bold text-gray-700 dark:text-white transition-all"
                            />
                        </div>

                        {/* Montant Max Reduction (pour %) */}
                        {formData.type === 'PERCENTAGE' && (
                            <div>
                                <label className="block text-sm font-black text-gray-700 dark:text-white uppercase mb-2">Réduction Max (DT)</label>
                                <input 
                                    type="number"
                                    step="0.001"
                                    value={formData.montantMaxReduction}
                                    onChange={(e) => setFormData({...formData, montantMaxReduction: e.target.value})}
                                    className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-800 border-2 border-gray-100 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-0 font-bold text-gray-700 dark:text-white transition-all"
                                    placeholder="Laisser vide pour illimité"
                                />
                            </div>
                        )}

                        {/* Max Utilisations */}
                        <div>
                            <label className="block text-sm font-black text-gray-700 dark:text-white uppercase mb-2">Nombre max d'utilisations</label>
                            <input 
                                type="number"
                                value={formData.maxUtilisations}
                                onChange={(e) => setFormData({...formData, maxUtilisations: e.target.value})}
                                className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-800 border-2 border-gray-100 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-0 font-bold text-gray-700 dark:text-white transition-all"
                                placeholder="Laisser vide pour illimité"
                            />
                        </div>

                        {/* Utilisation Par Client */}
                        <div>
                            <label className="block text-sm font-black text-gray-700 dark:text-white uppercase mb-2">Utilisations par client</label>
                            <input 
                                type="number"
                                required
                                min="1"
                                value={formData.utilisationParClient}
                                onChange={(e) => setFormData({...formData, utilisationParClient: e.target.value})}
                                className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-800 border-2 border-gray-100 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-0 font-bold text-gray-700 dark:text-white transition-all"
                            />
                        </div>

                        {/* Dates */}
                        <div>
                            <label className="block text-sm font-black text-gray-700 dark:text-white uppercase mb-2">Date de début</label>
                            <input 
                                type="datetime-local"
                                required
                                value={formData.dateDebut}
                                onChange={(e) => setFormData({...formData, dateDebut: e.target.value})}
                                className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-800 border-2 border-gray-100 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-0 font-bold text-gray-700 dark:text-white transition-all"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-black text-gray-700 dark:text-white uppercase mb-2">Date de fin</label>
                            <input 
                                type="datetime-local"
                                required
                                value={formData.dateFin}
                                onChange={(e) => setFormData({...formData, dateFin: e.target.value})}
                                className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-800 border-2 border-gray-100 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-0 font-bold text-gray-700 dark:text-white transition-all"
                            />
                        </div>
                    </div>

                    {/* Footer Buttons */}
                    <div className="pt-6 border-t border-gray-100 dark:border-slate-700 flex justify-end gap-3">
                        <button 
                            type="button"
                            onClick={() => setShowAddModal(false)}
                            className="px-6 py-3 bg-gray-50 dark:bg-slate-700 hover:bg-gray-100 dark:hover:bg-slate-600 text-gray-600 dark:text-slate-300 rounded-2xl font-black transition-all"
                        >
                            Annuler
                        </button>
                        <button 
                            type="submit"
                            className="px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black shadow-xl shadow-blue-100 dark:shadow-none transition-all"
                        >
                            {editingCode ? "Mettre à jour" : "Créer le code"}
                        </button>
                    </div>
                </form>
            </Modal>
        </div>
    );
};

export default CodePromoManagement;
