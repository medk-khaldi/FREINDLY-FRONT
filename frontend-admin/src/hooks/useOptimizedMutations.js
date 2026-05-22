import { useMutation } from '@tanstack/react-query';
import { useInvalidateQueries } from './useOptimizedData';
import { 
  createStock, 
  updateStock, 
  deleteStock,
  createProduct,
  updateProduct,
  deleteProduct,
  createOrder,
  updateOrder,
  cancelOrder,
  prepareOrder,
  createDelivery,
  deleteDelivery,
  createChauffeur,
  updateChauffeur,
  deleteChauffeur,
  createCamion,
  updateCamion,
  deleteCamion,
  createVoyage,
  updateVoyage,
  deleteVoyage
} from '../services';

export const useOptimizedMutations = (showMessage) => {
  const invalidate = useInvalidateQueries();

  // Mutations pour les stocks
  const createStockMutation = useMutation({
    mutationFn: createStock,
    onSuccess: () => {
      invalidate.invalidateStocks();
      showMessage("✅ Stock ajouté avec succès");
    },
    onError: (err) => {
      showMessage("❌ Erreur ajout stock: " + (err.response?.data?.message || err.message));
    }
  });

  const updateStockMutation = useMutation({
    mutationFn: ({ id, data }) => updateStock(id, data),
    onSuccess: () => {
      invalidate.invalidateStocks();
      showMessage("✅ Stock modifié avec succès");
    },
    onError: (err) => {
      showMessage("❌ Erreur modification stock: " + (err.response?.data?.message || err.message));
    }
  });

  const deleteStockMutation = useMutation({
    mutationFn: deleteStock,
    onSuccess: () => {
      invalidate.invalidateStocks();
      showMessage("✅ Stock supprimé");
    },
    onError: (err) => {
      showMessage("❌ Erreur suppression");
    }
  });

  // Mutations pour les produits
  const createProductMutation = useMutation({
    mutationFn: createProduct,
    onSuccess: () => {
      invalidate.invalidateProducts();
      showMessage("✅ Produit ajouté avec succès");
    },
    onError: (err) => {
      showMessage("❌ Erreur ajout produit: " + (err.response?.data?.message || err.message));
    }
  });

  const updateProductMutation = useMutation({
    mutationFn: ({ id, data }) => updateProduct(id, data),
    onSuccess: () => {
      invalidate.invalidateProducts();
      showMessage("✅ Produit modifié avec succès");
    },
    onError: (err) => {
      showMessage("❌ Erreur modification produit: " + (err.response?.data?.message || err.message));
    }
  });

  const deleteProductMutation = useMutation({
    mutationFn: deleteProduct,
    onSuccess: () => {
      invalidate.invalidateProducts();
      showMessage("✅ Produit supprimé");
    },
    onError: (err) => {
      showMessage("❌ Erreur suppression: " + (err.response?.data?.message || err.message));
    }
  });

  // Mutations pour les commandes
  const createOrderMutation = useMutation({
    mutationFn: createOrder,
    onSuccess: () => {
      // Invalider commandes ET stocks car la création réserve du stock
      invalidate.invalidateOrders();
      invalidate.invalidateStocks();
      showMessage("✅ Commande créée avec succès");
    },
    onError: (err) => {
      showMessage("❌ Erreur création commande: " + (err.response?.data?.message || err.message));
      throw err; // Relancer pour que le composant sache qu'il y a eu une erreur
    }
  });

  const updateOrderMutation = useMutation({
    mutationFn: ({ commandeId, data }) => updateOrder(commandeId, data),
    onSuccess: () => {
      invalidate.invalidateOrders();
      invalidate.invalidateStocks();
      showMessage("✅ Commande modifiée avec succès");
    },
    onError: (err) => {
      showMessage("❌ Erreur modification commande: " + (err.response?.data?.message || err.message));
      throw err;
    }
  });

  const prepareOrderMutation = useMutation({
    mutationFn: prepareOrder,
    onSuccess: () => {
      invalidate.invalidateOrders();
      showMessage("✅ Commande préparée");
    },
    onError: (err) => {
      showMessage("❌ " + (err.response?.data?.message || "Erreur"));
    }
  });

  const cancelOrderMutation = useMutation({
    mutationFn: cancelOrder,
    onSuccess: () => {
      invalidate.invalidateOrders();
      invalidate.invalidateStocks();
      showMessage("✅ Commande annulée et stock libéré");
    },
    onError: (err) => {
      showMessage("❌ Erreur annulation");
    }
  });

  // Mutations pour les livraisons
  const createDeliveryMutation = useMutation({
    mutationFn: ({ commandeId, data }) => createDelivery(commandeId, data),
    onSuccess: () => {
      invalidate.invalidateDeliveries();
      invalidate.invalidateOrders();
      showMessage("✅ Livraison créée avec succès");
    },
    onError: (err) => {
      showMessage("❌ Erreur création livraison: " + (err.response?.data?.message || err.message));
      throw err;
    }
  });

  const deleteDeliveryMutation = useMutation({
    mutationFn: deleteDelivery,
    onSuccess: () => {
      invalidate.invalidateDeliveries();
      invalidate.invalidateOrders();
      invalidate.invalidateStocks();
      showMessage("✅ Livraison annulée");
    },
    onError: (err) => {
      showMessage("❌ Erreur: " + (err.response?.data?.message || err.message));
    }
  });

  // Mutations pour les chauffeurs
  const createChauffeurMutation = useMutation({
    mutationFn: createChauffeur,
    onSuccess: () => {
      invalidate.invalidateChauffeurs();
      showMessage("✅ Chauffeur créé avec succès");
    },
    onError: (err) => {
      showMessage("❌ Erreur création chauffeur: " + (err.response?.data?.message || err.message));
    }
  });

  const updateChauffeurMutation = useMutation({
    mutationFn: ({ id, data }) => updateChauffeur(id, data),
    onSuccess: () => {
      invalidate.invalidateChauffeurs();
      showMessage("✅ Chauffeur modifié avec succès");
    },
    onError: (err) => {
      showMessage("❌ Erreur modification: " + (err.response?.data?.message || err.message));
    }
  });

  const deleteChauffeurMutation = useMutation({
    mutationFn: deleteChauffeur,
    onSuccess: () => {
      invalidate.invalidateChauffeurs();
      showMessage("✅ Chauffeur supprimé avec succès");
    },
    onError: (err) => {
      showMessage("❌ Erreur suppression: " + (err.response?.data?.message || err.message));
    }
  });

  // Mutations pour les camions
  const createCamionMutation = useMutation({
    mutationFn: createCamion,
    onSuccess: () => {
      invalidate.invalidateCamions();
      showMessage("✅ Camion créé avec succès");
    },
    onError: (err) => {
      showMessage("❌ Erreur: " + (err.response?.data?.message || err.message));
    }
  });

  const updateCamionMutation = useMutation({
    mutationFn: ({ id, data }) => updateCamion(id, data),
    onSuccess: () => {
      invalidate.invalidateCamions();
      showMessage("✅ Camion modifié avec succès");
    },
    onError: (err) => {
      showMessage("❌ Erreur: " + (err.response?.data?.message || err.message));
    }
  });

  const deleteCamionMutation = useMutation({
    mutationFn: deleteCamion,
    onSuccess: () => {
      invalidate.invalidateCamions();
      showMessage("✅ Camion supprimé");
    },
    onError: (err) => {
      showMessage("❌ Erreur: " + (err.response?.data?.message || err.message));
    }
  });

  // Mutations pour les voyages
  const createVoyageMutation = useMutation({
    mutationFn: createVoyage,
    onSuccess: () => {
      invalidate.invalidateVoyages();
      showMessage("✅ Voyage créé avec succès");
    },
    onError: (err) => {
      showMessage("❌ Erreur: " + (err.response?.data?.message || err.message));
    }
  });

  const updateVoyageMutation = useMutation({
    mutationFn: ({ id, data }) => updateVoyage(id, data),
    onSuccess: () => {
      invalidate.invalidateVoyages();
      showMessage("✅ Voyage modifié avec succès");
    },
    onError: (err) => {
      showMessage("❌ Erreur: " + (err.response?.data?.message || err.message));
    }
  });

  const deleteVoyageMutation = useMutation({
    mutationFn: deleteVoyage,
    onSuccess: () => {
      invalidate.invalidateVoyages();
      showMessage("✅ Voyage annulé");
    },
    onError: (err) => {
      showMessage("❌ Erreur: " + (err.response?.data?.message || err.message));
    }
  });

  return {
    // Stocks
    createStock: createStockMutation,
    updateStock: updateStockMutation,
    deleteStock: deleteStockMutation,
    
    // Produits
    createProduct: createProductMutation,
    updateProduct: updateProductMutation,
    deleteProduct: deleteProductMutation,
    
    // Commandes
    createOrder: createOrderMutation,
    updateOrder: updateOrderMutation,
    prepareOrder: prepareOrderMutation,
    cancelOrder: cancelOrderMutation,
    
    // Livraisons
    createDelivery: createDeliveryMutation,
    deleteDelivery: deleteDeliveryMutation,
    
    // Chauffeurs
    createChauffeur: createChauffeurMutation,
    updateChauffeur: updateChauffeurMutation,
    deleteChauffeur: deleteChauffeurMutation,
    
    // Camions
    createCamion: createCamionMutation,
    updateCamion: updateCamionMutation,
    deleteCamion: deleteCamionMutation,
    
    // Voyages
    createVoyage: createVoyageMutation,
    updateVoyage: updateVoyageMutation,
    deleteVoyage: deleteVoyageMutation
  };
};