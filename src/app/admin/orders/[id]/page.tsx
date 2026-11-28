import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DeliveryBlock, OrderBadge, OrderHistory, OrderLines, PaymentBadge } from "@/components/OrderBits";
import { OrderActions } from "@/components/OrderActions";
import { PageHead } from "@/components/Shell";
import { requireAdminPage } from "@/lib/auth";
import { getOrderSummaryForClient } from "@/lib/data/orders";
import { dateTime } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Order" };

export default async function AdminOrder({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireAdminPage();
  const found = await getOrderSummaryForClient(id);
  if (!found) notFound();
  const { order, client } = found;
  const p = order.payment;
  const isPdf = p.receipt?.endsWith(".pdf");

  return (
    <>
      <p className="mb-2 text-sm text-mute">
        <Link href="/admin/orders" className="hover:text-glaze">Orders</Link> / {order.number}
      </p>
      <PageHead title={`Order ${order.number}`}>
        <div className="flex flex-wrap gap-2">
          <OrderBadge status={order.status} />
          <PaymentBadge status={p.status} />
        </div>
      </PageHead>

      <div className="grid items-start gap-6 xl:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <section className="panel p-6">
            <h2 className="mb-4 text-xl">Items</h2>
            <OrderLines order={order} />
          </section>

          <section className="panel p-6">
            <h2 className="mb-4 text-xl">Payment details</h2>
            {p.status === "unpaid" ? (
              <p className="text-[15px] text-mute">The client has not sent payment details yet.</p>
            ) : (
              <dl className="grid gap-4 text-[15px] sm:grid-cols-2">
                <div><dt className="text-sm text-mute">Paid from (name on account)</dt><dd className="font-semibold text-ink">{p.senderName || "Not given"}</dd></div>
                <div><dt className="text-sm text-mute">Reported</dt><dd className="font-semibold text-ink">{p.submittedAt ? dateTime(p.submittedAt) : "Not recorded"}</dd></div>
                {p.approvedAt && <div><dt className="text-sm text-mute">Approved</dt><dd className="font-semibold text-ok">{dateTime(p.approvedAt)}</dd></div>}
                {p.note && <div><dt className="text-sm text-mute">Reason given to client</dt><dd className="font-semibold text-bad">{p.note}</dd></div>}
              </dl>
            )}
            {p.receipt && (
              <div className="mt-5">
                <p className="mb-2 text-sm font-semibold text-ink">Receipt from the client</p>
                {isPdf ? (
                  <a href={`/api/files/${p.receipt}`} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">Open PDF receipt</a>
                ) : (
                  <a href={`/api/files/${p.receipt}`} target="_blank" rel="noopener noreferrer" className="block max-w-xs overflow-hidden rounded-lg border border-line">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/api/files/${p.receipt}`} alt="Payment receipt uploaded by the client" className="h-auto w-full" />
                  </a>
                )}
              </div>
            )}
          </section>

          <section className="panel p-6">
            <h2 className="mb-4 text-xl">History</h2>
            <OrderHistory order={order} />
          </section>
        </div>

        <div className="space-y-6">
          <section className="panel border-glaze/40 p-6">
            <h2 className="mb-4 text-xl">Actions</h2>
            <OrderActions orderId={order.id} status={order.status} payment={p.status} />
          </section>
          <section className="panel p-6">
            <h2 className="mb-3 text-xl">Client</h2>
            <p className="font-semibold text-ink">{client?.name ?? "Deleted account"}</p>
            <p className="text-[15px] text-mute">{client?.email}</p>
            {client && (
              <Link href={`/admin/chat?user=${client.id}`} className="btn btn-ghost btn-sm mt-3">Message client</Link>
            )}
          </section>
          <section className="panel p-6">
            <h2 className="mb-3 text-xl">Deliver to</h2>
            <DeliveryBlock order={order} />
          </section>
        </div>
      </div>
    </>
  );
}
