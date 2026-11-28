import type { Metadata } from "next";
import Link from "next/link";
import { ProductArt } from "@/components/Art";
import { PageHead } from "@/components/Shell";
import { requireAdminPage } from "@/lib/auth";
import { listAllProducts } from "@/lib/data/products";
import { categoryLabel, naira } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Products" };

export default async function AdminProducts() {
  await requireAdminPage();
  const products = await listAllProducts();

  return (
    <>
      <PageHead title="Products">
        <Link href="/admin/products/new" className="btn btn-primary">Add a product</Link>
      </PageHead>
      {products.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-white p-12 text-center">
          <p className="font-display text-xl font-bold text-deep">No products yet</p>
          <p className="mt-1 text-mute">Add your first product and it appears in the shop straight away.</p>
          <Link href="/admin/products/new" className="btn btn-primary mt-5">Add a product</Link>
        </div>
      ) : (
        <ul className="panel divide-y divide-line">
          {products.map((p) => (
            <li key={p.id}>
              <Link href={`/admin/products/${p.id}`} className="flex items-center gap-4 p-3 hover:bg-porcelain/60 sm:px-5">
                <ProductArt product={p} className="w-14 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-ink">{p.name}</p>
                  <p className="text-sm text-mute">{categoryLabel[p.category]}</p>
                </div>
                <div className="hidden flex-wrap items-center justify-end gap-2 sm:flex">
                  {!p.active && <span className="badge badge-neutral">Hidden</span>}
                  {p.featured && <span className="badge badge-info">Featured</span>}
                  <span className={`badge ${p.stock === 0 ? "badge-bad" : p.stock <= 5 ? "badge-warn" : "badge-neutral"}`}>
                    {p.stock === 0 ? "Sold out" : `${p.stock} in stock`}
                  </span>
                </div>
                <span className="w-24 text-right font-display font-bold text-deep">{naira(p.price)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
