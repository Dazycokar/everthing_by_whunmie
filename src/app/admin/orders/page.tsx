import type { Metadata } from "next";
import Link from "next/link";
import { OrderBadge, PaymentBadge } from "@/components/OrderBits";
import { PageHead } from "@/components/Shell";
import { requireAdminPage } from "@/lib/auth";
import { adminOrderCounts, listAdminOrders, type OrderFilter } from "@/lib/data/orders";
import { naira, shortDate } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Orders" };

const filters: { key: OrderFilter; label: string }[] = [
  { key: "action", label: "Needs action" },
  { key: "unpaid", label: "Awaiting payment" },
  { key: "paid", label: "Paid" },
  { key: "delivered", label: "Delivered" },
  { key: "closed", label: "Declined or cancelled" },
  { key: "all", label: "All" },
];

export default async function AdminOrders({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  await requireAdminPage();
  const { filter = "action" } = await searchParams;
  const active = filters.find((f) => f.key === filter) ?? filters[0];
  const [orders, counts] = await Promise.all([listAdminOrders(active.key), adminOrderCounts()]);

  return (
    <>
      <PageHead title="Orders" />
      <nav aria-label="Order filters" className="mb-5 flex flex-wrap gap-2">
        {filters.map((f) => (
          <Link
            key={f.key}
            href={`/admin/orders?filter=${f.key}`}
            aria-current={f.key === active.key ? "page" : undefined}
            className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors ${
              f.key === active.key ? "border-glaze bg-glaze text-white" : "border-line bg-white text-ink hover:border-glaze"
            }`}
          >
            {f.label} <span className={f.key === active.key ? "text-glaze-sky" : "text-mute"}>{counts[f.key]}</span>
          </Link>
        ))}
      </nav>

      {orders.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-white p-12 text-center">
          <p className="font-display text-xl font-bold text-deep">No orders here</p>
          <p className="mt-1 text-mute">Try another filter.</p>
        </div>
      ) : (
        <ul className="panel divide-y divide-line">
          {orders.map((o) => (
            <li key={o.id}>
              <Link href={`/admin/orders/${o.id}`} className="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-porcelain/60 sm:px-5">
                <div className="min-w-0">
                  <p className="font-semibold text-ink">{o.number} · {o.clientName}</p>
                  <p className="truncate text-sm text-mute">{shortDate(o.createdAt)} · {o.items.map((i) => `${i.qty} × ${i.name}`).join(", ")}</p>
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
    </>
  );
}
