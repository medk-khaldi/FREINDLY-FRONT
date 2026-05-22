import React from 'react';

const QuickActions = ({ onAction }) => {
  const actions = [
    {
      id: 'add-stock',
      title: 'Ajouter Stock',
      description: 'Enregistrer nouveau stock',
      icon: '📦',
      color: 'from-blue-500 to-blue-600',
      bgColor: 'bg-blue-50 hover:bg-blue-100'
    },
    {
      id: 'create-order',
      title: 'Créer Commande',
      description: 'Nouvelle commande',
      icon: '📋',
      color: 'from-green-500 to-green-600',
      bgColor: 'bg-green-50 hover:bg-green-100'
    },
    {
      id: 'view-stock',
      title: 'Stock Consolidé',
      description: 'Vue globale du stock',
      icon: '📊',
      color: 'from-purple-500 to-purple-600',
      bgColor: 'bg-purple-50 hover:bg-purple-100'
    },
    {
      id: 'manage-products',
      title: 'Gérer Produits',
      description: 'Ajouter/modifier produits',
      icon: '🏷️',
      color: 'from-amber-500 to-amber-600',
      bgColor: 'bg-amber-50 hover:bg-amber-100'
    }
  ];

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <h3 className="text-lg font-bold text-gray-800 mb-4">Actions Rapides</h3>
      <div className="grid grid-cols-2 gap-4">
        {actions.map((action) => (
          <button
            key={action.id}
            onClick={() => onAction(action.id)}
            className={`${action.bgColor} rounded-lg p-4 text-left transition-all duration-200 border border-gray-200 hover:shadow-md`}
          >
            <div className="text-3xl mb-2">{action.icon}</div>
            <h4 className="font-semibold text-gray-900 text-sm mb-1">
              {action.title}
            </h4>
            <p className="text-xs text-gray-600">
              {action.description}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
};

export default QuickActions;
