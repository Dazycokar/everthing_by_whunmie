import { body, fail, needUser, ok } from "@/lib/api";
import { placeOrder } from "@/lib/data/orders";
import { orderSchema } from "@/lib/schemas";
import { sendWhatsAppAlert } from "@/lib/whatsapp";

export async function POST(req: Request) {
  const auth = await needUser();
  if (auth.error) return auth.error;
  if (auth.user.role === "admin") return fail("Admin accounts cannot place orders. Use a client account.", 403);
  const parsed = await body(req, orderSchema);
  if (parsed.error) return parsed.error;
  const { items, delivery } = parsed.data;

  // Merge repeated products into one line.
  const wanted = new Map<string, number>();
  for (const i of items) wanted.set(i.productId, Math.min(20, (wanted.get(i.productId) ?? 0) + i.qty));

  const result = await placeOrder(auth.user.id, wanted, delivery);
  if ("error" in result) return fail(result.error, result.code);
  await sendWhatsAppAlert(`New order from ${auth.user.name}. Review it in Admin > Orders.`);
  return ok({ id: result.id }, 201);
}
