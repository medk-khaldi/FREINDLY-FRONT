import React, { createContext, useState, useContext, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { getMe, updateCart } from '../services/authService';
import { validateCart } from '../services/productService';
import configService from '../services/configService';

const CartContext = createContext();

export const useCart = () => useContext(CartContext);

export const CartProvider = ({ children }) => {
  const { user: client } = useAuth();
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [minOrderAmount, setMinOrderAmount] = useState(0);
  const [deliveryFeeConfig, setDeliveryFeeConfig] = useState(8);
  const [freeShippingThreshold, setFreeShippingThreshold] = useState(100);
  const [notification, setNotification] = useState(null);
  const [appliedPromo, setAppliedPromo] = useState(null); // { code, type, valeur, discountAmount }
  const [cartLoading, setCartLoading] = useState(false);
  const [stockError, setStockError] = useState(null); // { product, available, requested, suggested }
  
  // Get storage key based on current user
  const getStorageKey = () => client ? `marketplace_cart_${client.id || client._id}` : 'marketplace_cart_guest';

  const [cartItems, setCartItems] = useState([]);

  // Load cart when user changes
  useEffect(() => {
    const key = getStorageKey();
    let initialItems = [];
    
    // 1. Get initial data from localStorage or User Profile snapshot
    if (client && client.panier && client.panier.length > 0) {
      initialItems = client.panier.map(item => ({
        ...item,
        _id: item.produitId,
        quantity: item.quantite
      }));
    } else {
      const savedCart = localStorage.getItem(key);
      initialItems = savedCart ? JSON.parse(savedCart) : [];
    }
    
    setCartItems(initialItems);

    // 2. Refresh with "Real Data" from Server (even if it takes time)
    const refreshAllData = async () => {
      setCartLoading(true);
      try {
        // Fetch all configurations at once in a single optimized request
        const configPromise = configService.getAllConfigs()
          .then(configs => {
            const minOrder = configs.find(c => c.key === 'MIN_ORDER_AMOUNT');
            const deliveryFee = configs.find(c => c.key === 'DELIVERY_FEE');
            const freeShipping = configs.find(c => c.key === 'FREE_SHIPPING_THRESHOLD');

            if (minOrder) setMinOrderAmount(Number(minOrder.value));
            if (deliveryFee) setDeliveryFeeConfig(Number(deliveryFee.value));
            if (freeShipping) setFreeShippingThreshold(Number(freeShipping.value));
          })
          .catch(err => console.error("Failed to fetch configurations", err));

        if (initialItems.length > 0) {
          const productIds = initialItems.map(item => item._id);
          const freshProducts = await validateCart(productIds);
          
          setCartItems(prevItems => {
            return prevItems.map(item => {
              const fresh = freshProducts.find(p => p._id === item._id);
              if (fresh) {
                return {
                  ...item,
                  ...fresh,
                  quantity: item.quantity,
                  selectedLot: item.selectedLot
                };
              }
              return item;
            });
          });
        }
        
        await configPromise;
      } catch (err) {
        console.error("Failed to refresh cart data:", err);
      } finally {
        setCartLoading(false);
      }
    };
    
    refreshAllData();
  }, [client]); // eslint-disable-line react-hooks/exhaustive-deps

  // Save cart whenever it changes
  useEffect(() => {
    const key = getStorageKey();
    if (cartItems.length > 0 || localStorage.getItem(key)) {
      localStorage.setItem(key, JSON.stringify(cartItems));
      
      // Sync with DB if logged in
      if (client) {
        updateCart(cartItems).catch(err => 
          console.error("Failed to sync cart to DB:", err)
        );
      }
    }
  }, [cartItems, client]);

  const addToCart = (product, selectedLot = null, quantity = 1) => {
    // 1. Calculate how many units of this product are ALREADY in the cart (using current cartItems state)
    const unitsInCart = cartItems
      .filter(item => (item._id || item.id) === product._id)
      .reduce((total, item) => total + (item.quantity * (item.selectedLot?.quantite_unitaire || 1)), 0);
      
    const lotUnits = selectedLot?.quantite_unitaire || 1;
    const requestedUnits = quantity * lotUnits;
    const stock = product.stockDisponible;

    // Only block if stock is explicitly a number and we are exceeding it
    if (typeof stock === 'number' && (unitsInCart + requestedUnits > stock)) {
      const remainingUnits = stock - unitsInCart;

      
      if (remainingUnits <= 0) {
        setStockError({
          product,
          available: stock,
          requested: requestedUnits / lotUnits,
          type: 'OUT_OF_STOCK'
        });
        return;
      }
      
      // Cap the quantity to what's remaining
      const cappedQuantity = Math.floor(remainingUnits / lotUnits);
      if (cappedQuantity <= 0) {
        setStockError({
          product,
          available: stock,
          requested: requestedUnits / lotUnits,
          type: 'FORMAT_LIMIT'
        });
        return;
      }
      
      quantity = cappedQuantity;
      setStockError({
        product,
        available: stock,
        requested: requestedUnits / lotUnits,
        actualAdded: quantity,
        type: 'ADJUSTED'
      });
    } else {
      setNotification(product.nom);
      setTimeout(() => setNotification(null), 4000);
    }

    setCartItems(prevItems => {
      const cartItemId = selectedLot ? `${product._id}_${selectedLot._id}` : product._id;
      const existingItem = prevItems.find(item => 
        (item.cartItemId || item._id) === cartItemId
      );
      
      if (existingItem) {
        return prevItems.map(item =>
          (item.cartItemId || item._id) === cartItemId
          ? { ...item, quantity: item.quantity + quantity } : item
        );
      }
      return [...prevItems, { ...product, selectedLot, quantity, cartItemId }];
    });
  };

  const removeFromCart = (cartItemId) => {
    setCartItems(prevItems => prevItems.filter(item => (item.cartItemId || item._id) !== cartItemId));
  };

  const updateQuantity = (cartItemId, newQuantity) => {
    if (newQuantity < 1) {
      removeFromCart(cartItemId);
      return;
    }

    setCartItems(prevItems => {
      const targetItem = prevItems.find(item => (item.cartItemId || item._id) === cartItemId);
      if (!targetItem) return prevItems;

      // Calculate total units of this product EXCLUDING the target item
      const otherUnits = prevItems
        .filter(item => (item._id || item.id) === targetItem._id && (item.cartItemId || item._id) !== cartItemId)
        .reduce((total, item) => total + (item.quantity * (item.selectedLot?.quantite_unitaire || 1)), 0);
      
      const targetLotUnits = targetItem.selectedLot?.quantite_unitaire || 1;
      const newTotalUnits = otherUnits + (newQuantity * targetLotUnits);
      const stock = targetItem.stockDisponible;

      // Only block if stock is explicitly a number and we are exceeding it
      if (typeof stock === 'number' && newTotalUnits > stock) {
        const maxQuantity = Math.floor((stock - otherUnits) / targetLotUnits);
        
        setStockError({
          product: targetItem,
          available: stock,
          requested: newQuantity,
          actualAdded: maxQuantity,
          type: 'ADJUSTED_CART'
        });

        if (maxQuantity <= 0) return prevItems;
        
        return prevItems.map(item =>
          (item.cartItemId || item._id) === cartItemId ? { ...item, quantity: maxQuantity } : item
        );
      }


      return prevItems.map(item =>
        (item.cartItemId || item._id) === cartItemId ? { ...item, quantity: newQuantity } : item
      );
    });
  };

  const clearCart = () => {
    setCartItems([]);
    const key = getStorageKey();
    localStorage.removeItem(key);
  };

  const calculateItemTotal = (item) => {
    const unitPrice = item.prix_reference || item.prix || 0;
    const lotSize = (item.selectedLot && item.selectedLot.quantite_unitaire) || 1;
    const totalUnits = item.quantity * lotSize;

    const promo = item.promotionActive;
    
    if (!promo || !promo.actif) return unitPrice * totalUnits;
    
    const now = new Date();
    if (new Date(promo.dateDebut) > now || new Date(promo.dateFin) < now) return unitPrice * totalUnits;

    if (promo.type === 'PRIX') {
      const discountedUnitPrice = promo.isPercentage 
        ? unitPrice * (1 - (promo.reductionValeur || 0) / 100)
        : Math.max(0, unitPrice - (promo.reductionValeur || 0));
      return discountedUnitPrice * totalUnits;
    }

    if (promo.type === 'QUANTITE') {
      if (totalUnits >= (promo.quantiteMin || 0)) {
        if (promo.actionQuantite === 'GRATUIT') {
          // Pattern: Buy Min, get Free (ex: 11+1 free means pay for 11 out of 12)
          const patternSize = (promo.quantiteMin || 0) + (promo.quantiteGratuite || 0);
          if (patternSize > 0) {
            const freeUnits = Math.floor(totalUnits / patternSize) * (promo.quantiteGratuite || 0);
            return unitPrice * (totalUnits - freeUnits);
          }
        } else if (promo.actionQuantite === 'REDUCTION_LOT') {
          // Pattern: Bulk discount on entire line
          return (unitPrice * totalUnits) * (1 - (promo.reductionLotValeur || 0) / 100);
        }
      }
    }

    return unitPrice * totalUnits;
  };

  const cartTotal = cartItems.reduce((total, item) => {
    return total + calculateItemTotal(item);
  }, 0);

  const cartCount = cartItems.reduce((count, item) => count + item.quantity, 0);

  const cartSavings = cartItems.reduce((savings, item) => {
    let basePrice = item.prix_reference || item.prix || 0;
    if (item.selectedLot && item.selectedLot.quantite_unitaire) {
      basePrice *= item.selectedLot.quantite_unitaire;
    }
    const originalTotal = basePrice * item.quantity;
    return savings + (originalTotal - calculateItemTotal(item));
  }, 0);

  const promoDiscount = appliedPromo ? appliedPromo.discountAmount : 0;
  const finalTotal = cartTotal - promoDiscount;

  const clearPromo = () => setAppliedPromo(null);

  return (
    <CartContext.Provider value={{
      cartItems,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      calculateItemTotal,
      cartTotal,
      cartCount,
      cartSavings,
      isCartOpen,
      setIsCartOpen,
      notification,
      setNotification,
      appliedPromo,
      setAppliedPromo,
      promoDiscount,
      finalTotal,
      clearPromo,
      cartLoading,
      minOrderAmount,
      isBelowMinimum: finalTotal < minOrderAmount,
      remainingAmount: Math.max(0, minOrderAmount - finalTotal),
      deliveryFee: finalTotal >= freeShippingThreshold ? 0 : deliveryFeeConfig,
      freeShippingThreshold,
      remainingForFreeShipping: Math.max(0, freeShippingThreshold - finalTotal),
      stockError,
      setStockError
    }}>
      {children}
    </CartContext.Provider>
  );
};
