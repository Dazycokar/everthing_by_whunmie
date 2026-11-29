"use client";

import { useState } from "react";
import type { Product } from "@/lib/db";
import { ProductArt } from "./Art";

export function ProductGallery({ product }: { product: Product }) {
  const images = product.images?.length ? product.images : product.image ? [product.image] : [];
  const [selected, setSelected] = useState(0);

  return (
    <div>
      <ProductArt product={{ ...product, image: images[selected] }} className="w-full" />
      {images.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-2" aria-label="Product photos">
          {images.map((image, index) => (
            <button
              key={image}
              type="button"
              aria-label={`Show product photo ${index + 1}`}
              aria-pressed={selected === index}
              onClick={() => setSelected(index)}
              className={`rounded-md border-2 ${selected === index ? "border-glaze" : "border-transparent"}`}
            >
              <ProductArt product={{ ...product, image }} className="h-[72px] w-[72px]" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}