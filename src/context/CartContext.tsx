import React, { createContext, useContext, useEffect, useState } from 'react';
import { CartItem, Product } from '../types';
import { getEffectivePrice } from '../utils/format';

interface CartStoreMeta {
  storeId: string;
  storeName: string;
  storeSlug: string;
  storeOwnerId: string;
  acceptsCod: boolean;
  acceptsPayAtStore: boolean;
}

interface PersistedCart {
  store: CartStoreMeta | null;
  items: CartItem[];
}

interface CartContextValue {
  store: CartStoreMeta | null;
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  total: number;
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addToCart: (product: Product, storeMeta: CartStoreMeta, quantity?: number) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
}

const STORAGE_KEY = 'kts_cart_v1';

const CartContext = createContext<CartContextValue | undefined>(undefined);

function readSavedCart(): PersistedCart {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { store: null, items: [] };
    const parsed = JSON.parse(raw) as PersistedCart;
    return {
      store: parsed.store || null,
      items: Array.isArray(parsed.items) ? parsed.items : [],
    };
  } catch {
    return { store: null, items: [] };
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<PersistedCart>(readSavedCart);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  const addToCart = (product: Product, storeMeta: CartStoreMeta, quantity = 1) => {
    setCart((prev) => {
      // Cart is scoped to a single merchant storefront for clean order submission
      const isDifferentStore = prev.store && prev.store.storeId !== storeMeta.storeId;
      const baseItems = isDifferentStore ? [] : prev.items;

      const existingIdx = baseItems.findIndex((i) => i.product.productId === product.productId);
      let nextItems: CartItem[];
      if (existingIdx >= 0) {
        nextItems = baseItems.map((item, idx) =>
          idx === existingIdx
            ? { ...item, quantity: Math.min(product.stock || 99, item.quantity + quantity) }
            : item
        );
      } else {
        nextItems = [
          ...baseItems,
          { product, quantity: Math.max(1, Math.min(product.stock || 99, quantity)) },
        ];
      }
      return { store: storeMeta, items: nextItems };
    });
    setIsDrawerOpen(true);
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(productId);
      return;
    }
    setCart((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.product.productId === productId
          ? { ...item, quantity: Math.min(item.product.stock || 99, quantity) }
          : item
      ),
    }));
  };

  const removeItem = (productId: string) => {
    setCart((prev) => {
      const nextItems = prev.items.filter((i) => i.product.productId !== productId);
      return {
        store: nextItems.length === 0 ? null : prev.store,
        items: nextItems,
      };
    });
  };

  const clearCart = () => {
    setCart({ store: null, items: [] });
  };

  const itemCount = cart.items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = cart.items.reduce(
    (sum, i) => sum + getEffectivePrice(i.product.price, i.product.discountPrice) * i.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        store: cart.store,
        items: cart.items,
        itemCount,
        subtotal,
        total: subtotal,
        isDrawerOpen,
        openDrawer: () => setIsDrawerOpen(true),
        closeDrawer: () => setIsDrawerOpen(false),
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used inside CartProvider');
  }
  return ctx;
}
