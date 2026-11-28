"use client";

import Link from "next/link";
import { useCart } from "@/lib/cart";

export function CartLink() {
  const lines = useCart();
  const count = lines.reduce((n, l) => n + l.qty, 0);
  return (
    <Link href="/cart" className="relative inline-flex items-center gap-2 rounded-lg px-3 py-2 text-[15px] font-semibold text-ink hover:bg-glaze-soft">
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 4h2l2.2 11h10.6L20 7H6.2" />
        <circle cx="9" cy="19.5" r="1.3" />
        <circle cx="17" cy="19.5" r="1.3" />
      </svg>
      Cart
      {count > 0 && (
        <span className="inline-flex min-w-[1.35rem] items-center justify-center rounded-full bg-marigold px-1.5 text-xs font-bold text-deep" aria-label={`${count} items in cart`}>
          {count}
        </span>
      )}
    </Link>
  );
}
