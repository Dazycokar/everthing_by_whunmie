"use client";

import { useSyncExternalStore } from "react";

export interface CartLine {
  productId: string;
  qty: number;
}

const KEY = "ew_cart";
const EMPTY: CartLine[] = [];
const listeners = new Set<() => void>();
let cache: CartLine[] | null = null;

function parse(raw: string | null): CartLine[] {
  try {
    const data = JSON.parse(raw ?? "[]");
    if (!Array.isArray(data)) return [];
    return data
      .filter((l) => l && typeof l.productId === "string" && Number.isInteger(l.qty) && l.qty > 0)
      .map((l) => ({ productId: l.productId, qty: Math.min(20, l.qty) }));
  } catch {
    return [];
  }
}

function read(): CartLine[] {
  if (cache) return cache;
  cache = parse(typeof localStorage === "undefined" ? null : localStorage.getItem(KEY));
  return cache;
}

function write(lines: CartLine[]) {
  cache = lines;
  try {
    localStorage.setItem(KEY, JSON.stringify(lines));
  } catch {
    /* private mode: the cart still works until the tab closes */
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null; // another tab changed the cart
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useCart(): CartLine[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function addToCart(productId: string, qty = 1, max = 20) {
  const lines = read();
  const existing = lines.find((l) => l.productId === productId);
  const limit = Math.max(1, Math.min(20, max));
  if (existing) write(lines.map((l) => (l.productId === productId ? { ...l, qty: Math.min(limit, l.qty + qty) } : l)));
  else write([...lines, { productId, qty: Math.min(limit, qty) }]);
}

export function setQty(productId: string, qty: number) {
  write(read().map((l) => (l.productId === productId ? { ...l, qty: Math.max(1, Math.min(20, qty)) } : l)));
}

export function removeFromCart(productId: string) {
  write(read().filter((l) => l.productId !== productId));
}

export function clearCart() {
  write([]);
}
