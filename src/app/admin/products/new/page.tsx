import type { Metadata } from "next";
import { PageHead } from "@/components/Shell";
import { emptyProduct, ProductForm } from "@/components/ProductForm";
import { requireAdminPage } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Add a product" };

export default async function NewProduct() {
  await requireAdminPage();
  return (
    <>
      <PageHead title="Add a product" />
      <ProductForm initial={emptyProduct} />
    </>
  );
}
