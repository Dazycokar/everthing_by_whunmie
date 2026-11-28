import type { Metadata } from "next";
import Link from "next/link";
import { OrderBadge, PaymentBadge } from "@/components/OrderBits";
import { PageHead } from "@/components/Shell";
import { requireUser } from "@/lib/auth";
import { listClientOrders } from "@/lib/data/orders";
import { naira, shortDate } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My account" };

export default async function DashboardHome() {
  const user = await requireUser("/dashboard");
  const orders = await listClientOrders(user.id);
  const open = (o: (typeof orders)[number]) => o.status !== "declined" && o.status !== "cancelled";

  const toPay = orders.filter((o) => open(o) && (o.payment.status === "unpaid" || o.payment.status === "rejected"));
  const inProgress = orders.filter((o) => open(o) && o.status !== "delivered");
  const spent = orders.filter((o) => o.payment.status === "approved").reduce((n, o) => n + o.total, 0);

  return (
    <>
      <PageHead title={`Hello, ${user.name.split(" ")[0]}`}>
        <Link href="/shop" className="btn btn-primary">Continue shopping</Link>
      </PageHead>

      <dl className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Orders in progress", value: String(inProgress.length) },
          { label: "Waiting for your payment", value: String(toPay.length) },
          { label: "Paid and approved", value: naira(spent) },
        ].map((s) => (
          <div key={s.label} className="panel p-5">
            <dt className="text-sm text-mute">{s.label}</dt>
            <dd className="mt-1 font-display text-3xl font-bold text-deep">{s.value}</dd>
          </div>
        ))}
      </dl>

      {toPay.length > 0 && (
        <section className="mt-8 rounded-xl border border-marigold/50 bg-marigold-soft p-6" aria-labelledby="pay-now">
          <h2 id="pay-now" className="text-xl">Orders waiting for payment</h2>
          <ul className="mt-3 divide-y divide-marigold/30">
            {toPay.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-semibold text-ink">{o.number}</p>
                  <p className="text-sm text-mute">{naira(o.total)}{o.payment.status === "rejected" ? " · payment not confirmed" : ""}</p>
                </div>
                <Link href={`/pay/${o.id}`} className="btn btn-primary btn-sm">Pay now</Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xl">Recent orders</h2>
          {orders.length > 0 && <Link href="/dashboard/orders" className="text-[15px] font-semibold text-glaze hover:underline">See all</Link>}
        </div>
        {orders.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line bg-white p-10 text-center">
            <p className="font-display text-xl font-bold text-deep">No orders yet</p>
            <p className="mt-1 text-mute">When you place an order it shows up here with its payment status.</p>
            <Link href="/shop" className="btn btn-primary mt-5">Start shopping</Link>
          </div>
        ) : (
          <ul className="panel divide-y divide-line">
            {orders.slice(0, 5).map((o) => (
              <li key={o.id}>
                <Link href={`/dashboard/orders/${o.id}`} className="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-porcelain/60 sm:px-5">
                  <div>
                    <p className="font-semibold text-ink">{o.number}</p>
                    <p className="text-sm text-mute">{shortDate(o.createdAt)} · {o.items.reduce((n, i) => n + i.qty, 0)} items</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <OrderBadge status={o.status} />
                    <PaymentBadge status={o.payment.status} />
                    <span className="w-24 text-right font-display font-bold text-deep">{naira(o.total)}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
