import { body, needAdmin, ok } from "@/lib/api";
import { createProduct } from "@/lib/data/products";
import { productSchema } from "@/lib/schemas";

export async function POST(req: Request) {
  const auth = await needAdmin();
  if (auth.error) return auth.error;
  const parsed = await body(req, productSchema);
  if (parsed.error) return parsed.error;
  const d = parsed.data;

  const product = await createProduct({ ...d, image: d.image || null });
  return ok({ id: product.id }, 201);
}
