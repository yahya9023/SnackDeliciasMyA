"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from "react";

export type CartItem = {
  productId: string;
  nameEs: string;
  nameAr: string;
  unitPriceCents: number;
  quantity: number;
  subtotalCents: number;
  size?: "M" | "L" | "XL";
  sauceId?: string;
  sauceNameEs?: string;
  sauceNameAr?: string;
  noSauceSelected?: boolean;
};

type CartContextValue = {
  items: CartItem[];
  itemCount: number;
  subtotalCents: number;
  addItem: (product: { productId: string; nameEs: string; nameAr: string; unitPriceCents: number; size?: CartItem["size"]; sauceId?: string; sauceNameEs?: string; sauceNameAr?: string; noSauceSelected?: boolean }) => void;
  increment: (productId: string, size?: CartItem["size"], sauceId?: string, noSauceSelected?: boolean) => void;
  decrement: (productId: string, size?: CartItem["size"], sauceId?: string, noSauceSelected?: boolean) => void;
  changeQuantity: (productId: string, nextQuantity: number, size?: CartItem["size"], sauceId?: string, noSauceSelected?: boolean) => void;
  removeItem: (productId: string, size?: CartItem["size"], sauceId?: string, noSauceSelected?: boolean) => void;
  migrateProductIds: (mapping: Record<string, string>) => void;
  clearCart: () => void;
};

const STORAGE_KEY = "snack-delicias-mya-cart";
const EMPTY_CART_ITEMS: CartItem[] = [];
Object.freeze(EMPTY_CART_ITEMS);
const cartListeners = new Set<() => void>();
let cartSnapshot: CartItem[] = EMPTY_CART_ITEMS;

const CartContext = createContext<CartContextValue | null>(null);

function normalizeCartItem(item: Partial<CartItem>): CartItem | null {
  if (!item.productId || !item.nameEs || !item.nameAr) {
    return null;
  }

  const unitPriceCents = Number(item.unitPriceCents);
  const quantity = Number(item.quantity);
  if (!Number.isFinite(unitPriceCents) || unitPriceCents < 0 || !Number.isInteger(quantity) || quantity <= 0) {
    return null;
  }

  return {
    productId: item.productId,
    nameEs: item.nameEs,
    nameAr: item.nameAr,
    unitPriceCents,
    quantity,
    subtotalCents: unitPriceCents * quantity,
    ...(item.size ? { size: item.size } : {}),
    ...(item.sauceId ? { sauceId: item.sauceId, sauceNameEs: item.sauceNameEs, sauceNameAr: item.sauceNameAr } : {}),
    ...(item.noSauceSelected ? { noSauceSelected: true } : {}),
  };
}

function areCartItemsEqual(left: CartItem[], right: CartItem[]) {
  if (left === right) return true;
  if (left.length !== right.length) return false;

  return left.every((item, index) => {
    const other = right[index];
    return other !== undefined
      && item.productId === other.productId
      && item.nameEs === other.nameEs
      && item.nameAr === other.nameAr
      && item.unitPriceCents === other.unitPriceCents
      && item.quantity === other.quantity
      && item.subtotalCents === other.subtotalCents
      && item.size === other.size
      && item.sauceId === other.sauceId
      && item.sauceNameEs === other.sauceNameEs
      && item.sauceNameAr === other.sauceNameAr
      && item.noSauceSelected === other.noSauceSelected;
  });
}

function getCartSnapshot(): CartItem[] {
  return cartSnapshot;
}

function getServerCartSnapshot(): CartItem[] {
  return EMPTY_CART_ITEMS;
}

function readCartFromStorage(): CartItem[] {
  if (typeof window === "undefined") return cartSnapshot;

  try {
    const rawValue = window.localStorage.getItem(STORAGE_KEY);
    if (!rawValue) {
      const nextItems = EMPTY_CART_ITEMS;
      if (!areCartItemsEqual(cartSnapshot, nextItems)) {
        cartSnapshot = nextItems;
      }
      return cartSnapshot;
    }

    const parsed = JSON.parse(rawValue) as unknown;
    if (!Array.isArray(parsed)) {
      const nextItems = EMPTY_CART_ITEMS;
      if (!areCartItemsEqual(cartSnapshot, nextItems)) {
        cartSnapshot = nextItems;
      }
      return cartSnapshot;
    }

    const nextItems = parsed
      .map((value) => normalizeCartItem(value as Partial<CartItem>))
      .filter((value): value is CartItem => value !== null);

    if (areCartItemsEqual(cartSnapshot, nextItems)) {
      return cartSnapshot;
    }

    cartSnapshot = nextItems;
    return cartSnapshot;
  } catch {
    const nextItems = EMPTY_CART_ITEMS;
    if (!areCartItemsEqual(cartSnapshot, nextItems)) {
      cartSnapshot = nextItems;
    }
    return cartSnapshot;
  }
}

function writeCartToStorage(items: CartItem[]) {
  if (typeof window === "undefined") return;

  const normalizedItems = items.map((item) => ({
    ...item,
    subtotalCents: item.unitPriceCents * item.quantity,
  }));

  if (areCartItemsEqual(cartSnapshot, normalizedItems)) {
    return;
  }

  cartSnapshot = normalizedItems;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizedItems));
  cartListeners.forEach((listener) => listener());
}

function subscribeToCart(callback: () => void) {
  if (typeof window === "undefined") return () => {};

  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) {
      const nextItems = readCartFromStorage();
      if (!areCartItemsEqual(cartSnapshot, nextItems)) {
        cartSnapshot = nextItems;
      }
      callback();
    }
  };

  const stableCallback = callback;
  cartListeners.add(stableCallback);
  window.addEventListener("storage", handleStorage);

  return () => {
    cartListeners.delete(stableCallback);
    window.removeEventListener("storage", handleStorage);
  };
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const items = useSyncExternalStore(
    subscribeToCart,
    getCartSnapshot,
    getServerCartSnapshot,
  );

  useEffect(() => {
    const nextItems = readCartFromStorage();
    if (!areCartItemsEqual(cartSnapshot, nextItems)) {
      cartSnapshot = nextItems;
      cartListeners.forEach((listener) => listener());
    }
  }, []);

  const updateCart = useCallback((updater: CartItem[] | ((currentItems: CartItem[]) => CartItem[])) => {
    const snapshot = getCartSnapshot();
    const nextItems = typeof updater === "function"
      ? updater(snapshot)
      : updater;
    writeCartToStorage(nextItems);
  }, []);

  const migrateProductIds = useCallback((mapping: Record<string, string>) => {
    updateCart((currentItems) => {
      const migratedItems = new Map<string, CartItem>();
      currentItems.forEach((item) => {
        const productId = mapping[item.productId] ?? item.productId;
        const configurationKey = `${productId}:${item.size ?? ""}:${item.sauceId ?? ""}:${item.noSauceSelected ? "no-sauce" : ""}`;
        const existing = migratedItems.get(configurationKey);
        if (!existing) {
          migratedItems.set(configurationKey, { ...item, productId });
          return;
        }
        const quantity = existing.quantity + item.quantity;
        migratedItems.set(configurationKey, {
          ...existing,
          quantity,
          subtotalCents: existing.unitPriceCents * quantity,
        });
      });
      return [...migratedItems.values()];
    });
  }, [updateCart]);

  const value = useMemo<CartContextValue>(() => {
    const totals = items.reduce(
      (acc, item) => {
        acc.itemCount += item.quantity;
        acc.subtotalCents += item.subtotalCents;
        return acc;
      },
      { itemCount: 0, subtotalCents: 0 },
    );

    return {
      items,
      itemCount: totals.itemCount,
      subtotalCents: totals.subtotalCents,
      addItem: ({ productId, nameEs, nameAr, unitPriceCents, size, sauceId, sauceNameEs, sauceNameAr, noSauceSelected }) => {
        const sanitizedPrice = Number(unitPriceCents);
        if (!productId || !nameEs || !nameAr || !Number.isFinite(sanitizedPrice) || sanitizedPrice < 0) {
          return;
        }
        updateCart((currentItems) => {
          const existingIndex = currentItems.findIndex((item) => item.productId === productId && item.size === size && item.sauceId === sauceId && item.noSauceSelected === noSauceSelected);
          if (existingIndex === -1) {
            return [...currentItems, { productId, nameEs, nameAr, unitPriceCents: sanitizedPrice, quantity: 1, subtotalCents: sanitizedPrice, size, sauceId, sauceNameEs, sauceNameAr, noSauceSelected }];
          }
          const nextItems = [...currentItems];
          const existing = nextItems[existingIndex];
          const nextQuantity = existing.quantity + 1;
          nextItems[existingIndex] = {
            ...existing,
            quantity: nextQuantity,
            subtotalCents: existing.unitPriceCents * nextQuantity,
          };
          return nextItems;
        });
      },
      increment: (productId, size, sauceId, noSauceSelected) => {
        updateCart((currentItems) => currentItems.map((item) => {
          if (item.productId !== productId || item.size !== size || item.sauceId !== sauceId || item.noSauceSelected !== noSauceSelected) return item;
          const quantity = item.quantity + 1;
          return { ...item, quantity, subtotalCents: item.unitPriceCents * quantity };
        }));
      },
      decrement: (productId, size, sauceId, noSauceSelected) => {
        updateCart((currentItems) => currentItems
          .map((item) => {
            if (item.productId !== productId || item.size !== size || item.sauceId !== sauceId || item.noSauceSelected !== noSauceSelected) return item;
            const quantity = Math.max(1, item.quantity - 1);
            return { ...item, quantity, subtotalCents: item.unitPriceCents * quantity };
          })
          .filter((item) => item.quantity > 0));
      },
      changeQuantity: (productId, nextQuantity, size, sauceId, noSauceSelected) => {
        if (!Number.isInteger(nextQuantity) || nextQuantity < 1) {
          return;
        }
        updateCart((currentItems) => currentItems
          .map((item) => {
            if (item.productId !== productId || item.size !== size || item.sauceId !== sauceId || item.noSauceSelected !== noSauceSelected) return item;
            const quantity = Math.max(1, nextQuantity);
            return { ...item, quantity, subtotalCents: item.unitPriceCents * quantity };
          })
          .filter((item) => item.quantity > 0));
      },
      removeItem: (productId, size, sauceId, noSauceSelected) => {
        updateCart((currentItems) => currentItems.filter((item) => item.productId !== productId || item.size !== size || item.sauceId !== sauceId || item.noSauceSelected !== noSauceSelected));
      },
      migrateProductIds,
      clearCart: () => {
        updateCart([]);
      },
    };
  }, [items, migrateProductIds, updateCart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used inside CartProvider");
  }
  return context;
}
