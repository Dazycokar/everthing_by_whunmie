import { fail, needUser, ok } from "@/lib/api";
import { getOrder } from "@/lib/data/orders";

/** Used by the payment page to check whether the admin has approved the payment yet. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await needUser();
  if (auth.error) return auth.error;
  const { id } = await ctx.params;
  const order = await getOrder(id, auth.user.role === "admin" ? undefined : auth.user.id);
  if (!order) return fail("Order not found.", 404);
  return ok({
    status: order.status,
    payment: {
      status: order.payment.status,
      note: order.payment.note,
      approvedAt: order.payment.approvedAt,
    },
    updatedAt: order.updatedAt,
  });
}
