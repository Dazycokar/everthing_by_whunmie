import { needUser, ok } from "@/lib/api";
import { unreadForAdmin, unreadForClient } from "@/lib/data/chat";
import { attentionCount, clientCounts } from "@/lib/data/orders";

/** Counts for the little badges in the navigation. Polled every few seconds. */
export async function GET() {
  const auth = await needUser();
  if (auth.error) return auth.error;

  if (auth.user.role === "admin") {
    const [chat, attention] = await Promise.all([unreadForAdmin(), attentionCount()]);
    // Orders that need Whunmi to do something: accept them, or confirm a payment.
    return ok({ chat, attention });
  }
  const [chat, counts] = await Promise.all([unreadForClient(auth.user.id), clientCounts(auth.user.id)]);
  return ok({ chat, toPay: counts.toPay });
}
