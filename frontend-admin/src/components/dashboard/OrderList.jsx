import React from 'react';
import { formatIdBadge } from '../../utils/idFormatter';

const OrderList = ({ orders, onPrepare, onCancel }) => {
    const getStatusColor = (status) => {
        switch (status) {
            case 'preparee': return 'bg-green-100 text-green-700';
            case 'annulee': return 'bg-red-100 text-red-700';
            default: return 'bg-yellow-100 text-yellow-700';
        }
    };

    return (
        <div>
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Préparation des Commandes</h2>
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Point de vente</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Statut</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {orders.length > 0 ? orders.map((order) => (
                                <tr key={order._id} className="hover:bg-gray-50 transition-colors">
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-500">
                                        {order.id_formate || formatIdBadge(order, 'commande')}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-medium">{order.pointDeVente?.nom || "N/A"}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getStatusColor(order.statut)}`}>
                                            {order.statut || "en attente"}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm space-x-2">
                                        {order.statut?.toLowerCase() !== "preparee" && 
                                         order.statut?.toLowerCase() !== "annulee" && 
                                         order.statut?.toLowerCase() !== "echec" && 
                                         order.statut?.toLowerCase() !== "confirmee" && 
                                         order.statut?.toLowerCase() !== "en_livraison" && (
                                            <>
                                                <button
                                                    onClick={() => onPrepare(order._id)}
                                                    className="text-green-600 hover:text-green-800 bg-green-50 hover:bg-green-100 px-3 py-1 rounded-md transition-colors"
                                                >
                                                    Préparer
                                                </button>
                                                <button
                                                    onClick={() => onCancel(order._id)}
                                                    className="text-red-600 hover:text-red-800 bg-red-50 hover:bg-red-100 px-3 py-1 rounded-md transition-colors"
                                                >
                                                    Annuler
                                                </button>
                                            </>
                                        )}
                                    </td>
                                </tr>
                            )) : (
                                <tr>
                                    <td colSpan="4" className="px-6 py-12 text-center text-gray-500">
                                        Aucune commande disponible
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

export default OrderList;
