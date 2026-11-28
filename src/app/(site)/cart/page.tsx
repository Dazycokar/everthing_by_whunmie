import type { Metadata } from "next";
import { CartView } from "@/components/CartView";
import { listShopProducts } from "@/lib/data/products";
import { readSettings } from "@/lib/data/settings";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your cart" };

export default async function CartPage() {
  const [all, settings] = await Promise.all([listShopProducts(), readSettings()]);
  const products = all
    .map(({ id, slug, name, price, stock, tone, icon, image }) => ({ id, slug, name, price, stock, tone, icon, image }));

  return (
    <div className="container-page pb-8 pt-10">
      <h1 className="mb-8 text-4xl sm:text-5xl">Your cart</h1>
      <CartView products={products} deliveryFee={settings.deliveryFee} />
    </div>
  );
}
