import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddToCart } from "@/components/AddToCart";
import { ProductArt } from "@/components/Art";
import { ProductCard } from "@/components/ProductCard";
import { getShopProduct, listRelated } from "@/lib/data/products";
import { categoryLabel, naira } from "@/lib/format";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Ctx): Promise<Metadata> {
  const { slug } = await params;
  const p = await getShopProduct(slug);
  return { title: p?.name ?? "Product", description: p?.description };
}

export default async function ProductPage({ params }: Ctx) {
  const { slug } = await params;
  const product = await getShopProduct(slug);
  if (!product) notFound();

  const related = await listRelated(product.category, product.id, 4);

  return (
    <div className="container-page pb-8 pt-8">
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-mute">
        <Link href="/shop" className="hover:text-glaze">Shop</Link>
        <span className="mx-2">/</span>
        <Link href={`/shop?category=${product.category}`} className="hover:text-glaze">{categoryLabel[product.category]}</Link>
      </nav>

      <div className="grid gap-10 md:grid-cols-2 lg:gap-16">
        <ProductArt product={product} className="w-full" />
        <div>
          <h1 className="text-3xl sm:text-4xl">{product.name}</h1>
          <p className="mt-4 font-display text-3xl font-bold text-glaze">{naira(product.price)}</p>
          <p className="mt-1 text-sm text-mute">
            {product.stock <= 0 ? "Sold out" : product.stock <= 5 ? `Only ${product.stock} left in stock` : "In stock"}
          </p>
          <p className="mt-6 max-w-prose text-[17px] leading-relaxed text-ink">{product.description}</p>

          <div className="mt-8">
            <AddToCart productId={product.id} stock={product.stock} />
          </div>

          <div className="mt-8 rounded-xl border border-line bg-white p-5 text-[15px]">
            <p className="font-semibold text-ink">How you pay</p>
            <p className="mt-1 text-mute">
              Place your order, then pay by bank transfer on the payment page. Whunmie confirms it and your order page shows Payment approved.
            </p>
            <Link href="/dashboard/chat" className="mt-3 inline-block font-semibold text-glaze hover:underline">
              Have a question? Message Whunmie
            </Link>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-20">
          <h2 className="mb-6 text-2xl">More from {categoryLabel[product.category].toLowerCase()}</h2>
          <div className="grid grid-cols-2 gap-x-5 gap-y-9 md:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
