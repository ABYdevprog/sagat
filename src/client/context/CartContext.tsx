import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { Watch, CartItem, CartCalculation } from '../../shared/types';
import { calculateCartTotals, FREE_SHIPPING_THRESHOLD_TMT } from '../../shared/constants';
import { api, getCartSessionId } from '../utils/api';
import { useAuth } from './AuthContext';

export interface ExtendedCartItem {
  id?: string;
  watchId: string;
  quantity: number;
  unitPriceTMT: number;
  priceTMT: number;
  itemTotalTMT: number;
  availableStock: number;
  brand: string;
  modelName: string;
  referenceNumber: string;
  thumbnailUrl: string;
  mainImage?: string;
  watch?: Watch;
}

export interface CartContextType {
  cart: CartCalculation | null;
  items: ExtendedCartItem[];
  itemCount: number;
  subtotalTMT: number;
  shippingFeeTMT: number;
  grandTotalTMT: number;
  freeShippingEligible: boolean;
  isLoading: boolean;
  isDrawerOpen: boolean;
  isCartDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  setIsDrawerOpen: (open: boolean) => void;
  setIsCartDrawerOpen: (open: boolean) => void;
  addItem: (watchOrId: Watch | string, quantity?: number) => Promise<boolean>;
  addToCart: (watchOrId: Watch | string, quantity?: number) => Promise<boolean>;
  updateQuantity: (watchId: string, quantity: number) => Promise<boolean>;
  removeItem: (watchId: string) => Promise<boolean>;
  clearCart: () => Promise<boolean>;
  refreshCart: () => Promise<void>;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

function normalizeCartItems(rawItems: any[]): ExtendedCartItem[] {
  if (!Array.isArray(rawItems)) return [];
  return rawItems.map((item) => {
    const watch = item.watch || {};
    const unitPrice = Number(item.unitPriceTMT || item.priceTMT || watch.priceTMT || 0);
    const qty = Number(item.quantity) || 1;
    const stock = Number(
      item.availableStock !== undefined
        ? item.availableStock
        : watch.stockCount !== undefined
        ? watch.stockCount
        : 10
    );

    return {
      id: item.id,
      watchId: item.watchId || watch.id,
      quantity: qty,
      unitPriceTMT: unitPrice,
      priceTMT: unitPrice,
      itemTotalTMT: Number(item.itemTotalTMT || unitPrice * qty),
      availableStock: stock,
      brand: item.brand || watch.brand || 'Luxury Watch',
      modelName: item.modelName || item.model || watch.modelName || 'Timepiece',
      referenceNumber: item.referenceNumber || watch.referenceNumber || '',
      thumbnailUrl: item.thumbnailUrl || item.mainImage || watch.thumbnailUrl || '/images/watch-placeholder.svg',
      mainImage: item.mainImage || item.thumbnailUrl || watch.thumbnailUrl,
      watch: item.watch || undefined,
    };
  });
}

export const CartProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { isAuthenticated, user } = useAuth();
  const [items, setItems] = useState<ExtendedCartItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);

  // Derive calculations deterministically
  const totals = calculateCartTotals(
    items.map((i) => ({ priceTMT: i.unitPriceTMT, quantity: i.quantity }))
  );

  const subtotalTMT = totals.subtotalTMT;
  const shippingFeeTMT = totals.shippingFeeTMT;
  const grandTotalTMT = totals.grandTotalTMT;
  const freeShippingEligible = totals.freeShippingEligible;
  const itemCount = totals.itemCount;

  const refreshCart = useCallback(async () => {
    try {
      const res = await api.get<any>('/cart');
      const raw = res?.items || res?.cart?.items || [];
      setItems(normalizeCartItems(raw));
    } catch (err) {
      console.error('Error refreshing cart:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Refresh cart on mount and when auth status changes
  useEffect(() => {
    refreshCart();
  }, [isAuthenticated, user?.id, refreshCart]);

  const addItem = async (watchOrId: Watch | string, quantity = 1): Promise<boolean> => {
    const watchId = typeof watchOrId === 'string' ? watchOrId : watchOrId.id;
    const existing = items.find((i) => i.watchId === watchId);
    const existingQty = existing ? existing.quantity : 0;
    const newQty = existingQty + quantity;

    if (existing && newQty > existing.availableStock) {
      return false;
    }

    try {
      const res = await api.post<any>('/cart', { watchId, quantity });
      const raw = res?.items || res?.cart?.items || [];
      if (raw.length > 0) {
        setItems(normalizeCartItems(raw));
      } else {
        await refreshCart();
      }
      setIsDrawerOpen(true);
      return true;
    } catch (err: any) {
      console.error('Failed to add item to cart:', err);
      throw err;
    }
  };

  const updateQuantity = async (watchId: string, quantity: number): Promise<boolean> => {
    if (quantity <= 0) {
      return removeItem(watchId);
    }

    const item = items.find((i) => i.watchId === watchId);
    if (item && quantity > item.availableStock) {
      return false;
    }

    // Optimistic update
    const previous = [...items];
    setItems((curr) =>
      curr.map((i) =>
        i.watchId === watchId
          ? {
              ...i,
              quantity,
              itemTotalTMT: i.unitPriceTMT * quantity,
            }
          : i
      )
    );

    try {
      const res = await api.put<any>(`/cart/${watchId}`, { quantity });
      const raw = res?.items || res?.cart?.items;
      if (raw) {
        setItems(normalizeCartItems(raw));
      }
      return true;
    } catch (err) {
      // Rollback
      setItems(previous);
      console.error('Failed to update quantity:', err);
      throw err;
    }
  };

  const removeItem = async (watchId: string): Promise<boolean> => {
    const previous = [...items];
    setItems((curr) => curr.filter((i) => i.watchId !== watchId));

    try {
      const res = await api.delete<any>(`/cart/${watchId}`);
      const raw = res?.items || res?.cart?.items;
      if (raw) {
        setItems(normalizeCartItems(raw));
      }
      return true;
    } catch (err) {
      setItems(previous);
      console.error('Failed to remove item:', err);
      throw err;
    }
  };

  const clearCart = async (): Promise<boolean> => {
    setItems([]);
    try {
      await api.delete<any>('/cart');
      return true;
    } catch (err) {
      console.error('Failed to clear cart:', err);
      return false;
    }
  };

  const openDrawer = () => setIsDrawerOpen(true);
  const closeDrawer = () => setIsDrawerOpen(false);

  return (
    <CartContext.Provider
      value={{
        cart: {
          items: items as any,
          subtotalTMT,
          shippingFeeTMT,
          grandTotalTMT,
          freeShippingEligible,
          itemCount,
        },
        items,
        itemCount,
        subtotalTMT,
        shippingFeeTMT,
        grandTotalTMT,
        freeShippingEligible,
        isLoading,
        isDrawerOpen,
        isCartDrawerOpen: isDrawerOpen,
        openDrawer,
        closeDrawer,
        setIsDrawerOpen,
        setIsCartDrawerOpen: setIsDrawerOpen,
        addItem,
        addToCart: addItem,
        updateQuantity,
        removeItem,
        clearCart,
        refreshCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export function useCart(): CartContextType {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}

export default CartContext;
