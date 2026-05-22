import { useQuery, useQueryClient } from '@tanstack/react-query';
import { 
  getAllStocks, 
  getAllProducts, 
  getAllOrders, 
  getAllDeliveries,
  getAllEntrepots,
  getAllChauffeurs,
  getAllCamions,
  getAllVoyages,
  getAllPointsDeVente,
  getAllCategories,
  getAllMarques,
  getAllUnites,
  getAllLots
} from '../services';

// Clés de cache standardisées
export const QUERY_KEYS = {
  STOCKS: ['stocks'],
  PRODUCTS: ['products'],
  ORDERS: ['orders'],
  DELIVERIES: ['deliveries'],
  ENTREPOTS: ['entrepots'],
  CHAUFFEURS: ['chauffeurs'],
  CAMIONS: ['camions'],
  VOYAGES: ['voyages'],
  POINTS_DE_VENTE: ['pointsDeVente'],
  CATEGORIES: ['categories'],
  MARQUES: ['marques'],
  UNITES: ['unites'],
  LOTS: ['lots']
};

// Configuration par défaut pour les queries
const DEFAULT_QUERY_CONFIG = {
  staleTime: 5 * 60 * 1000, // 5 minutes
  cacheTime: 10 * 60 * 1000, // 10 minutes
  refetchOnWindowFocus: false,
  retry: 2
};

// Hook pour les stocks avec cache optimisé
export const useStocks = () => {
  return useQuery({
    queryKey: QUERY_KEYS.STOCKS,
    queryFn: getAllStocks,
    ...DEFAULT_QUERY_CONFIG,
    select: (data) => Array.isArray(data) ? data : []
  });
};

// Hook pour les produits
export const useProducts = () => {
  return useQuery({
    queryKey: QUERY_KEYS.PRODUCTS,
    queryFn: getAllProducts,
    ...DEFAULT_QUERY_CONFIG,
    select: (data) => Array.isArray(data) ? data : []
  });
};

// Hook pour les commandes avec filtrage optimisé
export const useOrders = (filters = {}) => {
  return useQuery({
    queryKey: [...QUERY_KEYS.ORDERS, filters],
    queryFn: getAllOrders,
    ...DEFAULT_QUERY_CONFIG,
    select: (data) => {
      const orders = Array.isArray(data) ? data : [];
      
      // Filtrage côté client optimisé
      if (!filters.dateFilter && !filters.statusFilter) {
        return orders;
      }
      
      return orders.filter(order => {
        const matchesDate = !filters.dateFilter || (() => {
          const orderDate = order.date_commande || order.date_creation;
          if (!orderDate) return false;
          const orderDateStr = new Date(orderDate).toISOString().split('T')[0];
          return orderDateStr === filters.dateFilter;
        })();
        
        const matchesStatus = !filters.statusFilter || 
          filters.statusFilter === 'all' || 
          order.statut === filters.statusFilter;
        
        return matchesDate && matchesStatus;
      });
    }
  });
};

// Hook pour les livraisons
export const useDeliveries = () => {
  return useQuery({
    queryKey: QUERY_KEYS.DELIVERIES,
    queryFn: getAllDeliveries,
    ...DEFAULT_QUERY_CONFIG,
    select: (data) => Array.isArray(data) ? data : []
  });
};

// Hook pour les chauffeurs
export const useChauffeurs = () => {
  return useQuery({
    queryKey: QUERY_KEYS.CHAUFFEURS,
    queryFn: getAllChauffeurs,
    ...DEFAULT_QUERY_CONFIG,
    select: (data) => Array.isArray(data) ? data : []
  });
};

// Hook pour les camions
export const useCamions = () => {
  return useQuery({
    queryKey: QUERY_KEYS.CAMIONS,
    queryFn: getAllCamions,
    ...DEFAULT_QUERY_CONFIG,
    select: (data) => Array.isArray(data) ? data : []
  });
};

// Hook pour les voyages
export const useVoyages = () => {
  return useQuery({
    queryKey: QUERY_KEYS.VOYAGES,
    queryFn: getAllVoyages,
    ...DEFAULT_QUERY_CONFIG,
    select: (data) => Array.isArray(data) ? data : []
  });
};

// Hook pour les données de référence (moins fréquemment modifiées)
export const useReferenceData = () => {
  const entrepots = useQuery({
    queryKey: QUERY_KEYS.ENTREPOTS,
    queryFn: getAllEntrepots,
    staleTime: 30 * 60 * 1000, // 30 minutes pour les données de référence
    cacheTime: 60 * 60 * 1000, // 1 heure
    select: (data) => Array.isArray(data) ? data : []
  });

  const categories = useQuery({
    queryKey: QUERY_KEYS.CATEGORIES,
    queryFn: getAllCategories,
    staleTime: 30 * 60 * 1000,
    cacheTime: 60 * 60 * 1000,
    select: (data) => Array.isArray(data) ? data : []
  });

  const marques = useQuery({
    queryKey: QUERY_KEYS.MARQUES,
    queryFn: getAllMarques,
    staleTime: 30 * 60 * 1000,
    cacheTime: 60 * 60 * 1000,
    select: (data) => Array.isArray(data) ? data : []
  });

  const unites = useQuery({
    queryKey: QUERY_KEYS.UNITES,
    queryFn: getAllUnites,
    staleTime: 30 * 60 * 1000,
    cacheTime: 60 * 60 * 1000,
    select: (data) => Array.isArray(data) ? data : []
  });

  const pointsDeVente = useQuery({
    queryKey: QUERY_KEYS.POINTS_DE_VENTE,
    queryFn: getAllPointsDeVente,
    staleTime: 15 * 60 * 1000,
    cacheTime: 30 * 60 * 1000,
    select: (data) => Array.isArray(data) ? data : []
  });

  const lots = useQuery({
    queryKey: QUERY_KEYS.LOTS,
    queryFn: getAllLots,
    staleTime: 10 * 60 * 1000,
    cacheTime: 20 * 60 * 1000,
    select: (data) => Array.isArray(data) ? data : []
  });

  return {
    entrepots,
    categories,
    marques,
    unites,
    pointsDeVente,
    lots,
    isLoading: entrepots.isLoading || categories.isLoading || marques.isLoading || 
               unites.isLoading || pointsDeVente.isLoading || lots.isLoading,
    isError: entrepots.isError || categories.isError || marques.isError || 
             unites.isError || pointsDeVente.isError || lots.isError
  };
};

// Hook pour invalider les caches après mutations
export const useInvalidateQueries = () => {
  const queryClient = useQueryClient();

  return {
    invalidateStocks: () => queryClient.invalidateQueries({ queryKey: QUERY_KEYS.STOCKS }),
    invalidateProducts: () => queryClient.invalidateQueries({ queryKey: QUERY_KEYS.PRODUCTS }),
    invalidateOrders: () => queryClient.invalidateQueries({ queryKey: QUERY_KEYS.ORDERS }),
    invalidateDeliveries: () => queryClient.invalidateQueries({ queryKey: QUERY_KEYS.DELIVERIES }),
    invalidateChauffeurs: () => queryClient.invalidateQueries({ queryKey: QUERY_KEYS.CHAUFFEURS }),
    invalidateCamions: () => queryClient.invalidateQueries({ queryKey: QUERY_KEYS.CAMIONS }),
    invalidateVoyages: () => queryClient.invalidateQueries({ queryKey: QUERY_KEYS.VOYAGES }),
    invalidateReferenceData: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.CATEGORIES });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MARQUES });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.UNITES });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.LOTS });
    },
    invalidateAll: () => queryClient.invalidateQueries()
  };
};