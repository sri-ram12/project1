import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { CartItem, Product } from './supabase';

const STORAGE_KEY = 'store.cart.v1';

interface CartContextValue {
  items: CartItem[];
  count: number;
  subtotal: number;
  add: (product: Product, qty?: number) => void;
  remove: (productId: number) => void;
  setQuantity: (productId: number, qty: number) => void;
  clear: () => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

function load(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as CartItem[];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(load);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const value = useMemo<CartContextValue>(() => ({
    items,
    count: items.reduce((s, i) => s + i.quantity, 0),
    subtotal: items.reduce((s, i) => s + Number(i.product.price) * i.quantity, 0),
    add(product, qty = 1) {
      setItems((cur) => {
        const found = cur.find((i) => i.product.id === product.id);
        if (found) {
          return cur.map((i) =>
            i.product.id === product.id
              ? { ...i, quantity: Math.min(i.quantity + qty, product.stock || 99) }
              : i,
          );
        }
        return [...cur, { product, quantity: Math.min(qty, product.stock || 99) }];
      });
    },
    remove(productId) {
      setItems((cur) => cur.filter((i) => i.product.id !== productId));
    },
    setQuantity(productId, qty) {
      setItems((cur) =>
        qty <= 0
          ? cur.filter((i) => i.product.id !== productId)
          : cur.map((i) =>
              i.product.id === productId
                ? { ...i, quantity: Math.min(qty, i.product.stock || 99) }
                : i,
            ),
      );
    },
    clear() {
      setItems([]);
    },
  }), [items]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
