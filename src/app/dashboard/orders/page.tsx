import type { Metadata } from "next";
import Link from "next/link";
import { OrderBadge, PaymentBadge } from "@/components/OrderBits";
import { PageHead } from "@/components/Shell";
import { requireUser } from "@/lib/auth";
import { listClientOrders } from "@/lib/data/orders";
import { naira, shortDate } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My orders" };

export default async function MyOrders() {
  const user = await requireUser("/dashboard/orders");
  const orders = await listClientOrders(user.id);

  return (
    <>
      <PageHead title="My orders" />
      {orders.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-white p-12 text-center">
          <p className="font-display text-xl font-bold text-deep">No orders yet</p>
          <p className="mt-1 text-mute">Your orders and their payment status will appear here.</p>
          <Link href="/shop" className="btn btn-primary mt-5">Browse the shop</Link>
        </div>
      ) : (
        <ul className="panel divide-y divide-line">
          {orders.map((o) => {
            const needsPayment = (o.payment.status === "unpaid" || o.payment.status === "rejected") && o.status !== "declined" && o.status !== "cancelled";
            return (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-4 p-4 sm:px-5">
                <Link href={`/dashboard/orders/${o.id}`} className="min-w-0 flex-1">
                  <p className="font-semibold text-ink">{o.number}</p>
                  <p className="truncate text-sm text-mute">
                    {shortDate(o.createdAt)} · {o.items.map((i) => `${i.qty} × ${i.name}`).join(", ")}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <OrderBadge status={o.status} />
                    <PaymentBadge status={o.payment.status} />
                  </div>
                </Link>
                <div className="flex items-center gap-4">
                  <span className="font-display text-lg font-bold text-deep">{naira(o.total)}</span>
                  {needsPayment && <Link href={`/pay/${o.id}`} className="btn btn-primary btn-sm">Pay now</Link>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
