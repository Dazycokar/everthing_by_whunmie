import type { Metadata } from "next";
import Link from "next/link";
import { OrderBadge, PaymentBadge } from "@/components/OrderBits";
import { PageHead } from "@/components/Shell";
import { requireAdminPage } from "@/lib/auth";
import { adminOverview, listAdminOrders } from "@/lib/data/orders";
import { listLowStock } from "@/lib/data/products";
import { naira, shortDate } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin overview" };

export default async function AdminHome() {
  await requireAdminPage();
  const [overview, needsAction, lowStock] = await Promise.all([adminOverview(), listAdminOrders("action"), listLowStock(5)]);
  const { toConfirm, toAccept, revenue, clients } = overview;

  const stats = [
    { label: "Payments to confirm", value: String(toConfirm), tone: toConfirm ? "text-[#8A5A00]" : "text-deep" },
    { label: "New orders to accept", value: String(toAccept), tone: toAccept ? "text-[#8A5A00]" : "text-deep" },
    { label: "Approved payments", value: naira(revenue), tone: "text-deep" },
    { label: "Clients", value: String(clients), tone: "text-deep" },
  ];

  return (
    <>
      <PageHead title="Overview">
        <Link href="/admin/products/new" className="btn btn-primary">Add a product</Link>
      </PageHead>

      <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="panel p-5">
            <dt className="text-sm text-mute">{s.label}</dt>
            <dd className={`mt-1 font-display text-3xl font-bold ${s.tone}`}>{s.value}</dd>
          </div>
        ))}
      </dl>

      <section className="mt-8">
        <h2 className="mb-3 text-xl">Needs your attention</h2>
        {needsAction.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line bg-white p-10 text-center">
            <p className="font-display text-xl font-bold text-deep">Nothing waiting</p>
            <p className="mt-1 text-mute">New orders and payments to confirm will show up here.</p>
          </div>
        ) : (
          <ul className="panel divide-y divide-line">
            {needsAction.map((o) => (
              <li key={o.id}>
                <Link href={`/admin/orders/${o.id}`} className="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-porcelain/60 sm:px-5">
                  <div>
                    <p className="font-semibold text-ink">{o.number} · {o.clientName}</p>
                    <p className="text-sm text-mute">{shortDate(o.createdAt)}</p>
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

      {lowStock.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 text-xl">Running low</h2>
          <ul className="panel divide-y divide-line">
            {lowStock.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 p-4 sm:px-5">
                <span className="font-semibold text-ink">{p.name}</span>
                <span className="flex items-center gap-3">
                  <span className={`badge ${p.stock === 0 ? "badge-bad" : "badge-warn"}`}>{p.stock === 0 ? "Sold out" : `${p.stock} left`}</span>
                  <Link href={`/admin/products/${p.id}`} className="text-[15px] font-semibold text-glaze hover:underline">Restock</Link>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
