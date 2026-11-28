import type { Metadata } from "next";
import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { listShopProducts } from "@/lib/data/products";
import type { Category } from "@/lib/db";
import { categoryLabel } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Shop" };

type Params = { category?: string; q?: string; sort?: string };

export default async function ShopPage({ searchParams }: { searchParams: Promise<Params> }) {
  const { category, q = "", sort = "featured" } = await searchParams;
  const validCategory = category && category in categoryLabel ? (category as Category) : undefined;
  const products = await listShopProducts({ category: validCategory, q, sort });

  const pills: { key: string; label: string; href: string }[] = [
    { key: "", label: "All", href: "/shop" },
    ...(Object.keys(categoryLabel) as Category[]).map((c) => ({ key: c, label: categoryLabel[c], href: `/shop?category=${c}` })),
  ];

  return (
    <div className="container-page pb-8 pt-10">
      <h1 className="text-4xl sm:text-5xl">{validCategory ? categoryLabel[validCategory] : "All products"}</h1>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <nav aria-label="Categories" className="flex flex-wrap gap-2">
          {pills.map((p) => {
            const active = (validCategory ?? "") === p.key;
            return (
              <Link
                key={p.key}
                href={p.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors ${
                  active ? "border-glaze bg-glaze text-white" : "border-line bg-white text-ink hover:border-glaze"
                }`}
              >
                {p.label}
              </Link>
            );
          })}
        </nav>

        <form action="/shop" className="flex flex-wrap items-center gap-2">
          {validCategory && <input type="hidden" name="category" value={validCategory} />}
          <label className="sr-only" htmlFor="q">Search products</label>
          <input id="q" name="q" defaultValue={q} placeholder="Search products" className="input w-52" />
          <label className="sr-only" htmlFor="sort">Sort by</label>
          <select id="sort" name="sort" defaultValue={sort} className="input w-auto">
            <option value="featured">Featured first</option>
            <option value="newest">Newest</option>
            <option value="price-asc">Price, low to high</option>
            <option value="price-desc">Price, high to low</option>
          </select>
          <button className="btn btn-ghost btn-sm" type="submit">Apply</button>
        </form>
      </div>

      {products.length === 0 ? (
        <div className="mt-12 rounded-xl border border-dashed border-line bg-white p-10 text-center">
          <p className="font-display text-xl font-bold text-deep">No products match that search</p>
          <p className="mt-1 text-mute">Try a different word, or browse everything.</p>
          <Link href="/shop" className="btn btn-primary mt-5">Show all products</Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-9 md:grid-cols-3 lg:grid-cols-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
