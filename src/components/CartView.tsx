"use client";

import Link from "next/link";
import { ProductArt } from "./Art";
import { removeFromCart, setQty, useCart } from "@/lib/cart";
import { naira } from "@/lib/format";
import type { Tone } from "@/lib/db";

export interface CartProduct {
  id: string;
  slug: string;
  name: string;
  price: number;
  stock: number;
  tone: Tone;
  icon: string;
  image?: string;
}

export function CartView({ products, deliveryFee }: { products: CartProduct[]; deliveryFee: number }) {
  const lines = useCart();
  const byId = new Map(products.map((p) => [p.id, p]));
  const rows = lines.flatMap((l) => {
    const product = byId.get(l.productId);
    return product ? [{ product, qty: Math.min(l.qty, Math.max(1, product.stock)) }] : [];
  });
  const subtotal = rows.reduce((n, r) => n + r.product.price * r.qty, 0);

  if (rows.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-line bg-white p-12 text-center">
        <p className="font-display text-xl font-bold text-deep">Your cart is empty</p>
        <p className="mt-1 text-mute">Add a few things and they will show up here.</p>
        <Link href="/shop" className="btn btn-primary mt-5">Browse the shop</Link>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <ul className="divide-y divide-line rounded-xl border border-line bg-white">
        {rows.map(({ product, qty }) => (
          <li key={product.id} className="flex gap-4 p-4 sm:p-5">
            <ProductArt product={product} className="w-24 shrink-0 sm:w-28" />
            <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link href={`/product/${product.slug}`} className="font-semibold text-ink hover:text-glaze">{product.name}</Link>
                  <p className="text-sm text-mute">{naira(product.price)} each</p>
                </div>
                <p className="font-display text-lg font-bold text-deep">{naira(product.price * qty)}</p>
              </div>
              <div className="flex items-center justify-between">
                <div className="inline-flex items-center rounded-lg border border-line" role="group" aria-label={`Quantity for ${product.name}`}>
                  <button className="h-9 w-9 text-lg font-semibold hover:text-glaze disabled:opacity-40" disabled={qty <= 1} onClick={() => setQty(product.id, qty - 1)} aria-label="Decrease quantity">−</button>
                  <span className="w-8 text-center text-sm font-semibold">{qty}</span>
                  <button className="h-9 w-9 text-lg font-semibold hover:text-glaze disabled:opacity-40" disabled={qty >= Math.min(20, product.stock)} onClick={() => setQty(product.id, qty + 1)} aria-label="Increase quantity">+</button>
                </div>
                <button className="text-sm font-semibold text-bad hover:underline" onClick={() => removeFromCart(product.id)}>Remove</button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <aside className="panel h-fit p-6">
        <h2 className="text-xl">Order summary</h2>
        <dl className="mt-4 space-y-2 text-[15px]">
          <div className="flex justify-between"><dt className="text-mute">Items</dt><dd className="font-semibold">{naira(subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-mute">Delivery</dt><dd className="font-semibold">{naira(deliveryFee)}</dd></div>
          <div className="flex justify-between border-t border-line pt-3 text-base"><dt className="font-semibold">Total</dt><dd className="font-display text-xl font-bold text-deep">{naira(subtotal + deliveryFee)}</dd></div>
        </dl>
        <Link href="/checkout" className="btn btn-primary mt-6 w-full">Continue to checkout</Link>
        <p className="mt-3 text-center text-sm text-mute">You pay by bank transfer after you place the order.</p>
      </aside>
    </div>
  );
}
