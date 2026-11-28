import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderLines } from "@/components/OrderBits";
import { PayPanel } from "@/components/PayPanel";
import { requireUser } from "@/lib/auth";
import { getOrder } from "@/lib/data/orders";
import { readSettings } from "@/lib/data/settings";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Payment" };

export default async function PayPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/pay/${id}`);
  const order = await getOrder(id, user.id);
  if (!order) notFound();
  const { bankName, accountName, accountNumber } = await readSettings();

  return (
    <div className="container-page pb-8 pt-10">
      <p className="text-sm text-mute">
        <Link href="/dashboard/orders" className="hover:text-glaze">My orders</Link> / {order.number}
      </p>
      <h1 className="mb-8 mt-2 text-4xl sm:text-5xl">Pay for order {order.number}</h1>

      <div className="grid items-start gap-8 lg:grid-cols-[1fr_400px]">
        <PayPanel
          orderId={order.id}
          number={order.number}
          total={order.total}
          initial={{ status: order.status, payment: order.payment.status, note: order.payment.note, approvedAt: order.payment.approvedAt }}
          bank={{ bankName, accountName, accountNumber }}
        />
        <aside className="panel p-6">
          <h2 className="mb-4 text-xl">Order summary</h2>
          <OrderLines order={order} />
        </aside>
      </div>
    </div>
  );
}
