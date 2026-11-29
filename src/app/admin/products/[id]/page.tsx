import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHead } from "@/components/Shell";
import { ProductForm } from "@/components/ProductForm";
import { requireAdminPage } from "@/lib/auth";
import { getProductById } from "@/lib/data/products";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Edit product" };

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireAdminPage();
  const p = await getProductById(id);
  if (!p) notFound();

  return (
    <>
      <PageHead title="Edit product" />
      <ProductForm
        initial={{
          id: p.id,
          name: p.name,
          category: p.category,
          description: p.description,
          price: p.price,
          stock: p.stock,
          tone: p.tone,
          icon: p.icon,
          image: p.image,
          images: p.images,
          featured: p.featured,
          active: p.active,
        }}
      />
    </>
  );
}
