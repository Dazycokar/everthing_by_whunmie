import { fail, needUser, ok } from "@/lib/api";
import { cancelOrder } from "@/lib/data/orders";

/** A client can cancel until Whunmie has accepted the order or approved a payment. */
export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await needUser();
  if (auth.error) return auth.error;
  const { id } = await ctx.params;

  const outcome = await cancelOrder(id, auth.user.id);
  if (outcome === "missing") return fail("Order not found.", 404);
  if (outcome === "state") return fail("This order can no longer be cancelled. Message Whunmie for help.", 409);
  return ok({ ok: true });
}
