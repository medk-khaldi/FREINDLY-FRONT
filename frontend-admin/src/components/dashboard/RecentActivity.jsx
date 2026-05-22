import { formatIdBadge } from '../../utils/idFormatter';
import { getClientInfo } from '../../utils/clientInfoUtils';


const RecentActivity = ({ orders, deliveries }) => {
  // Combine and sort activities
  const activities = [
    ...orders.slice(0, 5).map(order => {
      const clientInfo = getClientInfo(order);
      return {
        id: order._id,
        type: 'order',
        title: `Commande ${order.id_formate || formatIdBadge(order, 'commande')}`,
        description: clientInfo.nom,
        status: order.statut,
        timestamp: order.createdAt || new Date(),
        icon: '📋',
        details: `${order.lignes?.length || 0} produit(s)`
      };
    }),
    ...deliveries.slice(0, 5).map(delivery => {
      const clientInfo = getClientInfo(delivery.commande);
      return {
        id: delivery._id,
        type: 'delivery',
        title: `Livraison ${formatIdBadge(delivery, 'livraison')}`,
        description: delivery.chauffeur?.utilisateur?.username || delivery.chauffeur?.username || 'Non assigné',
        status: delivery.statut,
        timestamp: delivery.dateLivraison || delivery.createdAt || new Date(),
        icon: '🚚',
        details: clientInfo.nom
      };
    })
  ].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, 8);

  const getStatusColor = (status) => {
    const colors = {
      'preparee': 'bg-green-100 text-green-700',
      'en_cours': 'bg-blue-100 text-blue-700',
      'EN_COURS': 'bg-blue-100 text-blue-700',
      'livree': 'bg-blue-600 text-white',
      'LIVREE': 'bg-blue-600 text-white',
      'annulee': 'bg-red-100 text-red-700',
      'ANNULEE': 'bg-red-100 text-red-700',
      'en_attente': 'bg-yellow-100 text-yellow-700',
      'EN_ATTENTE': 'bg-yellow-100 text-yellow-700'
    };
    return colors[status] || 'bg-gray-100 text-gray-700';
  };

  const getStatusLabel = (status) => {
    const labels = {
      'preparee': 'Préparée',
      'en_cours': 'En cours',
      'EN_COURS': 'En cours',
      'livree': 'Livrée',
      'LIVREE': 'Livrée',
      'annulee': 'Annulée',
      'ANNULEE': 'Annulée',
      'en_attente': 'En attente',
      'EN_ATTENTE': 'En attente'
    };
    return labels[status] || status;
  };

  const formatDate = (date) => {
    const d = new Date(date);
    const now = new Date();
    const diffMs = now - d;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'À l\'instant';
    if (diffMins < 60) return `Il y a ${diffMins} min`;
    if (diffHours < 24) return `Il y a ${diffHours}h`;
    if (diffDays < 7) return `Il y a ${diffDays}j`;
    return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <h3 className="text-lg font-bold text-gray-800 mb-4">Activité Récente</h3>
      <div className="space-y-4">
        {activities.length > 0 ? activities.map((activity) => (
          <div key={activity.id} className="flex items-start space-x-3 pb-4 border-b border-gray-100 last:border-0 last:pb-0">
            <div className="flex-shrink-0 w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center text-xl">
              {activity.icon}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">
                    {activity.title}
                  </p>
                  <p className="text-xs text-gray-600 truncate mt-0.5">
                    {activity.description}
                  </p>
                  {activity.details && (
                    <p className="text-xs text-gray-500 mt-0.5">
                      {activity.details}
                    </p>
                  )}
                </div>
                <span className="text-xs text-gray-400 ml-2 flex-shrink-0">
                  {formatDate(activity.timestamp)}
                </span>
              </div>
              <div className="mt-2">
                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${getStatusColor(activity.status)}`}>
                  {getStatusLabel(activity.status)}
                </span>
              </div>
            </div>
          </div>
        )) : (
          <div className="text-center py-12">
            <div className="text-5xl mb-3">📭</div>
            <p className="text-gray-500 text-sm">Aucune activité récente</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default RecentActivity;
