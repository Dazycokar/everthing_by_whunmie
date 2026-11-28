import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CheckoutForm } from "@/components/CheckoutForm";
import { requireUser } from "@/lib/auth";
import { listShopProducts } from "@/lib/data/products";
import { readSettings } from "@/lib/data/settings";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const user = await requireUser("/checkout");
  if (user.role === "admin") redirect("/admin");
  const [all, settings] = await Promise.all([listShopProducts(), readSettings()]);
  const products = all
    .map(({ id, slug, name, price, stock, tone, icon, image }) => ({ id, slug, name, price, stock, tone, icon, image }));

  return (
    <div className="container-page pb-8 pt-10">
      <h1 className="mb-8 text-4xl sm:text-5xl">Checkout</h1>
      <CheckoutForm
        products={products}
        deliveryFee={settings.deliveryFee}
        defaults={{ name: user.name, phone: user.phone, address: user.address }}
      />
    </div>
  );
}
