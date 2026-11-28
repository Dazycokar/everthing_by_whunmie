import { fail, needUser, ok } from "@/lib/api";
import { getOrder, submitPayment } from "@/lib/data/orders";
import { ALLOW, removeUpload, saveUpload, UploadError } from "@/lib/files";

/** The client tells us they have sent the transfer, with the name on their account and an optional receipt. */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await needUser();
  if (auth.error) return auth.error;
  const { id } = await ctx.params;

  const existing = await getOrder(id, auth.user.id);
  if (!existing) return fail("Order not found.", 404);
  if (existing.status === "declined" || existing.status === "cancelled") return fail("This order is closed, so it cannot be paid.", 409);
  if (existing.payment.status === "approved") return fail("This order is already paid.", 409);
  if (existing.payment.status === "submitted") return fail("You already sent a payment. Wait for Whunmie to confirm it.", 409);

  const form = await req.formData().catch(() => null);
  if (!form) return fail("The request could not be read.");
  const senderName = String(form.get("senderName") ?? "").trim().slice(0, 80);
  if (!senderName) return fail("Enter the name on the account you paid from.", 422);

  let receipt: string | undefined;
  const file = form.get("receipt");
  if (file instanceof File && file.size > 0) {
    try {
      receipt = await saveUpload(file, "r", { maxBytes: 5 * 1024 * 1024, allow: ALLOW.receipt });
    } catch (err) {
      if (err instanceof UploadError) return fail(err.message);
      throw err;
    }
  }

  const outcome = await submitPayment(id, auth.user.id, senderName, receipt);

  if (outcome !== "done") {
    await removeUpload(receipt);
    return fail("This order can no longer take a payment.", 409);
  }
  if (existing.payment.receipt !== receipt) await removeUpload(existing.payment.receipt);
  return ok({ ok: true });
}
