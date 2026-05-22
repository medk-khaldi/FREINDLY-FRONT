import React, { useState } from 'react';
import Modal from '../common/Modal';

const StockList = ({ stocks, products, entrepots, onCreate, onDelete }) => {
    const [showModal, setShowModal] = useState(false);
    const [newItem, setNewItem] = useState({
        produit: "",
        entrepot: "",
        quantite: 0,
        prix_unitaire: 0
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        onCreate(newItem);
        setShowModal(false);
        setNewItem({ produit: "", entrepot: "", quantite: 0, prix_unitaire: 0 });
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-800">Gestion du Stock</h2>
                <button
                    onClick={() => setShowModal(true)}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition flex items-center"
                >
                    <span className="mr-2">+</span> Ajouter Stock
                </button>
            </div>

            {/* Modal */}
            <Modal
                isOpen={showModal}
                onClose={() => setShowModal(false)}
                title="Ajouter du Stock"
                size="md"
            >
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">Produit</label>
                        <select
                            className="w-full border border-gray-300 dark:border-slate-600 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                            value={newItem.produit}
                            onChange={(e) => setNewItem({ ...newItem, produit: e.target.value })}
                            required
                        >
                            <option value="">Sélectionner un produit</option>
                            {products.map(p => (
                                <option key={p._id} value={p._id}>{p.nom}</option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">Entrepôt</label>
                        <select
                            className="w-full border border-gray-300 dark:border-slate-600 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                            value={newItem.entrepot}
                            onChange={(e) => setNewItem({ ...newItem, entrepot: e.target.value })}
                            required
                        >
                            <option value="">Sélectionner un entrepôt</option>
                            {entrepots.map(e => (
                                <option key={e._id} value={e._id}>{e.nom}</option>
                            ))}
                        </select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">Quantité</label>
                            <input
                                type="number"
                                min="0"
                                className="w-full border border-gray-300 dark:border-slate-600 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                                value={newItem.quantite}
                                onChange={(e) => setNewItem({ ...newItem, quantite: parseInt(e.target.value) || 0 })}
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">Prix Unitaire</label>
                            <input
                                type="number"
                                min="0"
                                step="0.001"
                                className="w-full border border-gray-300 dark:border-slate-600 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                                value={newItem.prix_unitaire}
                                onChange={(e) => setNewItem({ ...newItem, prix_unitaire: Math.round((parseFloat(e.target.value) || 0) * 1000) / 1000 })}
                                required
                            />
                        </div>
                    </div>
                    <div className="flex justify-end gap-3 mt-6 border-t border-gray-200 dark:border-slate-700 pt-4">
                        <button
                            type="button"
                            onClick={() => setShowModal(false)}
                            className="px-4 py-2 text-gray-700 dark:text-slate-300 bg-gray-100 dark:bg-slate-700 rounded-lg hover:bg-gray-200 dark:hover:bg-slate-600 transition"
                        >
                            Annuler
                        </button>
                        <button
                            type="submit"
                            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition shadow-sm"
                        >
                            Enregistrer
                        </button>
                    </div>
                </form>
            </Modal>

            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 overflow-hidden transition-colors">
                <div className="overflow-x-auto custom-scrollbar">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50 dark:bg-slate-900/50 transition-colors">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Produit</th>
                                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider hidden sm:table-cell">Entrepôt</th>
                                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Quantité</th>
                                <th className="px-6 py-3 text-right text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {stocks.length > 0 ? stocks.map((stock) => (
                                <tr key={stock._id} className="hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors">
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="flex items-center gap-3">
                                            <div className="h-10 w-10 shrink-0 bg-slate-50 dark:bg-slate-900 rounded-lg border border-slate-100 dark:border-slate-700 p-1 flex items-center justify-center">
                                                {stock.produit?.image ? (
                                                    <img
                                                        src={getImageUrl(stock.produit.image)}
                                                        alt=""
                                                        className="h-full w-full object-contain"
                                                    />
                                                ) : (
                                                    <div className="text-slate-300 font-bold text-sm">
                                                        {stock.produit?.nom?.charAt(0) || 'P'}
                                                    </div>
                                                )}
                                            </div>
                                            <div className="min-w-0">
                                                <div className="text-sm font-semibold text-gray-900 dark:text-slate-100">{stock.produit?.nom || "N/A"}</div>
                                                <div className="sm:hidden text-[10px] text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                                                    {stock.entrepot?.nom || "N/A"}
                                                </div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-slate-400 hidden sm:table-cell">{stock.entrepot?.nom || "N/A"}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900 dark:text-slate-100">{stock.quantite}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                                        <button
                                            onClick={() => onDelete(stock._id)}
                                            className="text-red-600 hover:text-red-900 bg-red-50 hover:bg-red-100 px-3 py-1 rounded-md transition-colors"
                                        >
                                            Supprimer
                                        </button>
                                    </td>
                                </tr>
                            )) : (
                                <tr>
                                    <td colSpan="4" className="px-6 py-12 text-center text-gray-500">
                                        Aucun stock disponible
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default StockList;
