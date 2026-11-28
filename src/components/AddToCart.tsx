"use client";

import Link from "next/link";
import { useState } from "react";
import { addToCart } from "@/lib/cart";

export function AddToCart({ productId, stock }: { productId: string; stock: number }) {
  const max = Math.min(20, stock);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  if (stock <= 0) {
    return (
      <p className="rounded-lg bg-[#E8EBF2] px-4 py-3 text-[15px] font-semibold text-mute">
        Sold out. Message Whunmie to ask when it is back.
      </p>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex items-center rounded-lg border border-line bg-white" role="group" aria-label="Quantity">
          <button type="button" className="h-11 w-11 text-xl font-semibold hover:text-glaze disabled:opacity-40" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Decrease quantity">
            −
          </button>
          <span className="w-10 text-center font-semibold" aria-live="polite">{qty}</span>
          <button type="button" className="h-11 w-11 text-xl font-semibold hover:text-glaze disabled:opacity-40" onClick={() => setQty((q) => Math.min(max, q + 1))} disabled={qty >= max} aria-label="Increase quantity">
            +
          </button>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            addToCart(productId, qty, max);
            setAdded(true);
            setTimeout(() => setAdded(false), 4000);
          }}
        >
          Add to cart
        </button>
      </div>
      <p className="mt-3 min-h-[1.5rem] text-[15px]" aria-live="polite">
        {added && (
          <span className="text-ok">
            Added to your cart.{" "}
            <Link href="/cart" className="font-semibold underline underline-offset-2">
              View cart
            </Link>
          </span>
        )}
      </p>
    </div>
  );
}
