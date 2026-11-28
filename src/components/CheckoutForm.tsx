"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { clearCart, useCart } from "@/lib/cart";
import { naira } from "@/lib/format";
import type { CartProduct } from "./CartView";

export function CheckoutForm({
  products,
  deliveryFee,
  defaults,
}: {
  products: CartProduct[];
  deliveryFee: number;
  defaults: { name: string; phone: string; address: string };
}) {
  const router = useRouter();
  const lines = useCart();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const byId = new Map(products.map((p) => [p.id, p]));
  const rows = lines.flatMap((l) => {
    const product = byId.get(l.productId);
    return product ? [{ product, qty: l.qty }] : [];
  });
  const subtotal = rows.reduce((n, r) => n + r.product.price * r.qty, 0);

  if (rows.length === 0 && !busy) {
    return (
      <div className="rounded-xl border border-dashed border-line bg-white p-12 text-center">
        <p className="font-display text-xl font-bold text-deep">Your cart is empty</p>
        <p className="mt-1 text-mute">Add something to your cart before checking out.</p>
        <Link href="/shop" className="btn btn-primary mt-5">Browse the shop</Link>
      </div>
    );
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const f = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: rows.map((r) => ({ productId: r.product.id, qty: r.qty })),
          delivery: {
            name: f.get("name"),
            phone: f.get("phone"),
            address: f.get("address"),
            city: f.get("city"),
            notes: f.get("notes") || undefined,
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Could not place your order. Try again.");
        setBusy(false);
        return;
      }
      clearCart();
      router.push(`/pay/${data.id}`);
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <div className="panel space-y-5 p-6 sm:p-7">
        <h2 className="text-xl">Delivery details</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="name" className="label">Recipient name</label>
            <input id="name" name="name" defaultValue={defaults.name} autoComplete="name" required className="input" />
          </div>
          <div>
            <label htmlFor="phone" className="label">Phone number</label>
            <input id="phone" name="phone" type="tel" defaultValue={defaults.phone} autoComplete="tel" required className="input" />
          </div>
        </div>
        <div>
          <label htmlFor="address" className="label">Delivery address</label>
          <input id="address" name="address" defaultValue={defaults.address} autoComplete="street-address" required className="input" />
        </div>
        <div>
          <label htmlFor="city" className="label">City</label>
          <input id="city" name="city" autoComplete="address-level2" required className="input" />
        </div>
        <div>
          <label htmlFor="notes" className="label">Note for Whunmie (optional)</label>
          <textarea id="notes" name="notes" rows={3} maxLength={300} className="input" placeholder="Landmark, preferred delivery time, gift wrap…" />
        </div>
      </div>

      <aside className="panel h-fit p-6">
        <h2 className="text-xl">Your order</h2>
        <ul className="mt-4 space-y-3 text-[15px]">
          {rows.map(({ product, qty }) => (
            <li key={product.id} className="flex justify-between gap-3">
              <span className="text-ink">{qty} × {product.name}</span>
              <span className="shrink-0 font-semibold">{naira(product.price * qty)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-2 border-t border-line pt-4 text-[15px]">
          <div className="flex justify-between"><dt className="text-mute">Items</dt><dd className="font-semibold">{naira(subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-mute">Delivery</dt><dd className="font-semibold">{naira(deliveryFee)}</dd></div>
          <div className="flex justify-between border-t border-line pt-3 text-base"><dt className="font-semibold">Total</dt><dd className="font-display text-xl font-bold text-deep">{naira(subtotal + deliveryFee)}</dd></div>
        </dl>

        {error && (
          <p role="alert" className="mt-4 rounded-lg bg-bad-soft px-3.5 py-2.5 text-sm font-semibold text-bad">{error}</p>
        )}
        <button type="submit" className="btn btn-primary mt-5 w-full" disabled={busy}>
          {busy ? "Placing order…" : "Place order and pay"}
        </button>
        <p className="mt-3 text-center text-sm text-mute">Next you will see the bank details to pay.</p>
      </aside>
    </form>
  );
}
