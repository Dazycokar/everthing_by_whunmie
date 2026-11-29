import { body, fail, needAdmin, ok } from "@/lib/api";
import { deleteProduct, updateProduct } from "@/lib/data/products";
import { removeUpload } from "@/lib/files";
import { productSchema } from "@/lib/schemas";

export async function PUT(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await needAdmin();
  if (auth.error) return auth.error;
  const { id } = await ctx.params;
  const parsed = await body(req, productSchema);
  if (parsed.error) return parsed.error;
  const d = parsed.data;

  const result = await updateProduct(id, { ...d, image: d.image || null });
  if (!result) return fail("Product not found.", 404);
  await Promise.all(result.removedImages.map(removeUpload));
  return ok({ ok: true });
}

/** Products that appear in orders are hidden instead of removed, so order history stays intact. */
export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await needAdmin();
  if (auth.error) return auth.error;
  const { id } = await ctx.params;

  const result = await deleteProduct(id);
  if (!result) return fail("Product not found.", 404);
  if (!result.hidden) await Promise.all(result.images.map(removeUpload));
  return ok({ hidden: result.hidden });
}
