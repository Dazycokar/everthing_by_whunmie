import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CancelOrder } from "@/components/CancelOrder";
import { DeliveryBlock, OrderBadge, OrderHistory, OrderLines, PaymentBadge } from "@/components/OrderBits";
import { PageHead } from "@/components/Shell";
import { requireUser } from "@/lib/auth";
import { getOrder } from "@/lib/data/orders";
import { dateTime, naira } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Order" };

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/dashboard/orders/${id}`);
  const order = await getOrder(id, user.id);
  if (!order) notFound();

  const closed = order.status === "declined" || order.status === "cancelled";
  const canCancel = order.status === "pending" && order.payment.status !== "approved";

  return (
    <>
      <p className="mb-2 text-sm text-mute">
        <Link href="/dashboard/orders" className="hover:text-glaze">My orders</Link> / {order.number}
      </p>
      <PageHead title={`Order ${order.number}`}>
        <div className="flex flex-wrap gap-2">
          <OrderBadge status={order.status} />
          <PaymentBadge status={order.payment.status} />
        </div>
      </PageHead>

      {/* The payment banner is the main thing a client wants to know. */}
      {order.payment.status === "approved" && (
        <div className="mb-6 flex items-center gap-4 rounded-xl border border-ok/30 bg-ok-soft p-5" role="status">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-ok text-white">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
          </span>
          <div>
            <p className="font-display text-xl font-bold text-ok">Payment approved</p>
            <p className="text-ink">Whunmie confirmed {naira(order.total)}{order.payment.approvedAt ? ` on ${dateTime(order.payment.approvedAt)}` : ""}.</p>
          </div>
        </div>
      )}
      {order.payment.status === "submitted" && !closed && (
        <div className="mb-6 rounded-xl border border-marigold/50 bg-marigold-soft p-5" role="status">
          <p className="font-display text-xl font-bold text-ink">Waiting for Whunmie to confirm your payment</p>
          <p className="mt-1 text-ink">This page will say Payment approved once she has checked the transfer.</p>
          <Link href={`/pay/${order.id}`} className="mt-3 inline-block font-semibold text-glaze hover:underline">Open payment page</Link>
        </div>
      )}
      {(order.payment.status === "unpaid" || order.payment.status === "rejected") && !closed && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-glaze/25 bg-glaze-soft p-5">
          <div>
            <p className="font-display text-xl font-bold text-deep">
              {order.payment.status === "rejected" ? "Payment not confirmed" : `Pay ${naira(order.total)} to complete your order`}
            </p>
            {order.payment.note && <p className="text-ink">Reason: {order.payment.note}</p>}
          </div>
          <Link href={`/pay/${order.id}`} className="btn btn-primary">Go to payment</Link>
        </div>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section className="panel p-6">
            <h2 className="mb-4 text-xl">Items</h2>
            <OrderLines order={order} />
          </section>
          <section className="panel p-6">
            <h2 className="mb-4 text-xl">What has happened</h2>
            <OrderHistory order={order} />
          </section>
        </div>
        <div className="space-y-6">
          <section className="panel p-6">
            <h2 className="mb-3 text-xl">Delivery</h2>
            <DeliveryBlock order={order} />
          </section>
          <section className="panel p-6">
            <h2 className="mb-3 text-xl">Need help?</h2>
            <p className="mb-4 text-[15px] text-mute">Message Whunmie about this order. Mention {order.number}.</p>
            <div className="flex flex-wrap gap-2">
              <Link href="/dashboard/chat" className="btn btn-ghost btn-sm">Open messages</Link>
              {canCancel && <CancelOrder orderId={order.id} />}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
