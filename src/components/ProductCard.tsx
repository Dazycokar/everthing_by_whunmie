import Link from "next/link";
import type { Product } from "@/lib/db";
import { categoryLabel, naira } from "@/lib/format";
import { ProductArt } from "./Art";

export function ProductCard({ product }: { product: Product }) {
  const soldOut = product.stock <= 0;
  return (
    <Link href={`/product/${product.slug}`} className="group block">
      <div className="relative transition-transform duration-200 group-hover:-translate-y-1">
        <ProductArt product={product} />
        {soldOut && <span className="badge badge-neutral absolute left-3 top-3 bg-white">Sold out</span>}
        {!soldOut && product.stock <= 5 && <span className="badge badge-warn absolute left-3 top-3">Only {product.stock} left</span>}
      </div>
      <div className="pt-3">
        <h3 className="font-sans text-[16px] font-semibold leading-snug tracking-normal text-ink group-hover:text-glaze">{product.name}</h3>
        <p className="mt-0.5 text-sm text-mute">{categoryLabel[product.category]}</p>
        <p className="mt-1 font-display text-lg font-bold text-deep">{naira(product.price)}</p>
      </div>
    </Link>
  );
}
