import type { Order } from "@/lib/db";
import { dateTime, naira, orderStatusLabel, orderTint, paymentStatusLabel, paymentTint, type Tint } from "@/lib/format";

export function Badge({ tint, children }: { tint: Tint; children: React.ReactNode }) {
  return <span className={`badge badge-${tint}`}>{children}</span>;
}

export const OrderBadge = ({ status }: { status: Order["status"] }) => <Badge tint={orderTint[status]}>{orderStatusLabel[status]}</Badge>;
export const PaymentBadge = ({ status }: { status: Order["payment"]["status"] }) => (
  <Badge tint={paymentTint[status]}>{paymentStatusLabel[status]}</Badge>
);

export function OrderLines({ order }: { order: Order }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-[15px]">
        <thead>
          <tr className="border-b border-line text-sm text-mute">
            <th className="py-2 pr-3 font-semibold">Item</th>
            <th className="px-3 py-2 text-right font-semibold">Qty</th>
            <th className="px-3 py-2 text-right font-semibold">Price</th>
            <th className="py-2 pl-3 text-right font-semibold">Total</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((i) => (
            <tr key={i.productId} className="border-b border-line/60">
              <td className="py-2.5 pr-3">{i.name}</td>
              <td className="px-3 py-2.5 text-right">{i.qty}</td>
              <td className="px-3 py-2.5 text-right">{naira(i.price)}</td>
              <td className="py-2.5 pl-3 text-right font-semibold">{naira(i.price * i.qty)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot className="text-[15px]">
          <tr><td colSpan={3} className="pr-3 pt-3 text-right text-mute">Items</td><td className="pt-3 text-right">{naira(order.subtotal)}</td></tr>
          <tr><td colSpan={3} className="pr-3 pt-1 text-right text-mute">Delivery</td><td className="pt-1 text-right">{naira(order.deliveryFee)}</td></tr>
          <tr><td colSpan={3} className="pr-3 pt-2 text-right font-semibold">Total</td><td className="pt-2 text-right font-display text-lg font-bold text-deep">{naira(order.total)}</td></tr>
        </tfoot>
      </table>
    </div>
  );
}

export function OrderHistory({ order }: { order: Order }) {
  return (
    <ol className="space-y-3">
      {[...order.history].reverse().map((h, i) => (
        <li key={i} className="flex gap-3 text-[15px]">
          <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-glaze" aria-hidden="true" />
          <div>
            <p className="text-ink">{h.text}</p>
            <p className="text-sm text-mute">{dateTime(h.at)}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function DeliveryBlock({ order }: { order: Order }) {
  const d = order.delivery;
  return (
    <address className="not-italic text-[15px] leading-relaxed">
      <p className="font-semibold text-ink">{d.name}</p>
      <p>{d.address}</p>
      <p>{d.city}</p>
      <p className="text-mute">{d.phone}</p>
      {d.notes && <p className="mt-2 rounded-lg bg-porcelain px-3 py-2 text-mute">“{d.notes}”</p>}
    </address>
  );
}
