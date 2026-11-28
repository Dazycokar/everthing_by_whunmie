import { isUuid, iso, sql, type Order, type OrderItem, type OrderStatus, type PaymentStatus } from "../db";

export type OrderFilter = "action" | "unpaid" | "paid" | "delivered" | "closed" | "all";

interface OrderRow {
  id: string;
  number: string;
  userId: string;
  subtotal: number;
  deliveryFee: number;
  total: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentSenderName: string | null;
  paymentReceipt: string | null;
  paymentSubmittedAt: Date | string | null;
  paymentApprovedAt: Date | string | null;
  paymentNote: string | null;
  delivery: Order["delivery"];
  items: OrderItem[] | null;
  history: { at: Date | string; text: string }[] | null;
  createdAt: Date | string;
  updatedAt: Date | string;
  clientName?: string;
  clientEmail?: string;
}

function mapOrder(row: OrderRow): Order {
  return {
    id: row.id,
    number: row.number,
    userId: row.userId,
    items: row.items ?? [],
    subtotal: Number(row.subtotal),
    deliveryFee: Number(row.deliveryFee),
    total: Number(row.total),
    status: row.status,
    payment: {
      status: row.paymentStatus,
      ...(row.paymentSenderName ? { senderName: row.paymentSenderName } : {}),
      ...(row.paymentReceipt ? { receipt: row.paymentReceipt } : {}),
      ...(row.paymentSubmittedAt ? { submittedAt: iso(row.paymentSubmittedAt) } : {}),
      ...(row.paymentApprovedAt ? { approvedAt: iso(row.paymentApprovedAt) } : {}),
      ...(row.paymentNote ? { note: row.paymentNote } : {}),
    },
    delivery: row.delivery,
    history: (row.history ?? []).map((entry) => ({ at: iso(entry.at), text: entry.text })),
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

const ORDER_PROJECTION = `
  select o.id, o.number, o.user_id, o.subtotal, o.delivery_fee, o.total, o.status,
         o.payment_status, o.payment_sender_name, o.payment_receipt, o.payment_submitted_at,
         o.payment_approved_at, o.payment_note, o.delivery, o.created_at, o.updated_at,
         coalesce((
           select json_agg(json_build_object(
             'productId', oi.product_id, 'name', oi.name, 'price', oi.price, 'qty', oi.qty
           ) order by oi.line_no)
           from order_items oi where oi.order_id = o.id
         ), '[]'::json) as items,
         coalesce((
           select json_agg(json_build_object('at', e.at, 'text', e.text) order by e.at)
           from order_events e where e.order_id = o.id
         ), '[]'::json) as history
  from orders o
`;

const ADMIN_ORDER_PROJECTION = `
  select o.id, o.number, o.user_id, o.subtotal, o.delivery_fee, o.total, o.status,
         o.payment_status, o.payment_sender_name, o.payment_receipt, o.payment_submitted_at,
         o.payment_approved_at, o.payment_note, o.delivery, o.created_at, o.updated_at,
         u.name as client_name, u.email as client_email,
         coalesce((
           select json_agg(json_build_object(
             'productId', oi.product_id, 'name', oi.name, 'price', oi.price, 'qty', oi.qty
           ) order by oi.line_no)
           from order_items oi where oi.order_id = o.id
         ), '[]'::json) as items,
         coalesce((
           select json_agg(json_build_object('at', e.at, 'text', e.text) order by e.at)
           from order_events e where e.order_id = o.id
         ), '[]'::json) as history
  from orders o
  join users u on u.id = o.user_id
`;

export async function listClientOrders(userId: string): Promise<Order[]> {
  if (!isUuid(userId)) return [];
  const rows = await sql.unsafe<OrderRow[]>(`${ORDER_PROJECTION} where o.user_id = $1 order by o.created_at desc`, [userId]);
  return rows.map(mapOrder);
}

export async function getOrder(id: string, userId?: string): Promise<Order | null> {
  if (!isUuid(id) || (userId !== undefined && !isUuid(userId))) return null;
  const rows = userId
    ? await sql.unsafe<OrderRow[]>(`${ORDER_PROJECTION} where o.id = $1 and o.user_id = $2 limit 1`, [id, userId])
    : await sql.unsafe<OrderRow[]>(`${ORDER_PROJECTION} where o.id = $1 limit 1`, [id]);
  return rows[0] ? mapOrder(rows[0]) : null;
}

export async function getOrderSummaryForClient(id: string): Promise<{
  order: Order;
  client: { id: string; name: string; email: string } | null;
} | null> {
  const order = await getOrder(id);
  if (!order) return null;
  const [client] = await sql<{ id: string; name: string; email: string }[]>`
    select id, name, email from users where id = ${order.userId} limit 1
  `;
  return { order, client: client ?? null };
}

export async function listAdminOrders(filter: OrderFilter = "all"): Promise<(Order & { clientName: string; clientEmail: string })[]> {
  const conditions: Record<OrderFilter, string> = {
    action: "where o.status = 'pending' or (o.payment_status = 'submitted' and o.status not in ('declined', 'cancelled'))",
    unpaid: "where o.payment_status in ('unpaid', 'rejected') and o.status not in ('declined', 'cancelled')",
    paid: "where o.payment_status = 'approved' and o.status <> 'delivered'",
    delivered: "where o.status = 'delivered'",
    closed: "where o.status in ('declined', 'cancelled')",
    all: "",
  };
  const where = conditions[filter] ?? conditions.all;
  const rows = await sql.unsafe<OrderRow[]>(`${ADMIN_ORDER_PROJECTION} ${where} order by o.created_at desc`);
  return rows.map((row) => ({ ...mapOrder(row), clientName: row.clientName ?? "", clientEmail: row.clientEmail ?? "" }));
}

export async function adminOrderCounts(): Promise<Record<OrderFilter, number>> {
  const [row] = await sql<Record<OrderFilter, number>[]>`
    select count(*) filter (where status = 'pending' or (payment_status = 'submitted' and status not in ('declined', 'cancelled')))::int as action,
           count(*) filter (where payment_status in ('unpaid', 'rejected') and status not in ('declined', 'cancelled'))::int as unpaid,
           count(*) filter (where payment_status = 'approved' and status <> 'delivered')::int as paid,
           count(*) filter (where status = 'delivered')::int as delivered,
           count(*) filter (where status in ('declined', 'cancelled'))::int as closed,
           count(*)::int as "all"
    from orders
  `;
  return row;
}

export async function adminOverview(): Promise<{ toConfirm: number; toAccept: number; revenue: number; clients: number }> {
  const [row] = await sql<{ toConfirm: number; toAccept: number; revenue: number | string; clients: number }[]>`
    select
      (select count(*)::int from orders where payment_status = 'submitted' and status not in ('declined', 'cancelled')) as "toConfirm",
      (select count(*)::int from orders where status = 'pending') as "toAccept",
      (select coalesce(sum(total), 0) from orders where payment_status = 'approved') as revenue,
      (select count(*)::int from users where role = 'client') as clients
  `;
  return { ...row, revenue: Number(row.revenue) };
}

export async function attentionCount(): Promise<number> {
  const [row] = await sql<{ count: number }[]>`
    select count(*)::int as count from orders
    where status = 'pending' or (payment_status = 'submitted' and status not in ('declined', 'cancelled'))
  `;
  return Number(row.count);
}

export async function clientCounts(userId: string): Promise<{ toPay: number }> {
  if (!isUuid(userId)) return { toPay: 0 };
  const [row] = await sql<{ toPay: number }[]>`
    select count(*)::int as "toPay" from orders
    where user_id = ${userId} and payment_status in ('unpaid', 'rejected')
      and status not in ('declined', 'cancelled')
  `;
  return { toPay: Number(row.toPay) };
}

export async function receiptOwner(name: string): Promise<{ userId: string; number: string } | null> {
  const [row] = await sql<{ userId: string; number: string }[]>`
    select user_id, number from orders where payment_receipt = ${name} limit 1
  `;
  return row ?? null;
}

export async function placeOrder(
  userId: string,
  wanted: Map<string, number>,
  delivery: Order["delivery"],
): Promise<{ id: string } | { error: string; code: number }> {
  if (!isUuid(userId)) return { error: "Your session has expired. Sign in again.", code: 401 };
  if (wanted.size < 1 || wanted.size > 30) return { error: "Your cart is empty or contains too many products.", code: 422 };
  for (const [productId, qty] of wanted) {
    if (!isUuid(productId) || !Number.isInteger(qty) || qty < 1 || qty > 20) {
      return { error: "One of the products or quantities is not valid.", code: 422 };
    }
  }

  return sql.begin(async (tx) => {
    const items: (OrderItem & { stock: number })[] = [];
    for (const [productId, qty] of [...wanted].sort(([a], [b]) => a.localeCompare(b))) {
      const [product] = await tx<{ id: string; name: string; price: number; stock: number; active: boolean }[]>`
        select id, name, price, stock, active from products where id = ${productId} for update
      `;
      if (!product || !product.active) return { error: "A product in your cart is no longer available. Review your cart.", code: 409 };
      if (product.stock < qty) {
        return { error: `${product.name} has only ${product.stock} left. Update your cart and try again.`, code: 409 };
      }
      items.push({ productId: product.id, name: product.name, price: product.price, qty, stock: product.stock });
    }

    const [settings] = await tx<{ deliveryFee: number }[]>`select delivery_fee from settings where id = 1`;
    if (!settings) throw new Error("Store settings are missing. Run the database migrations first.");
    const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
    const deliveryFee = Number(settings.deliveryFee);
    const total = subtotal + deliveryFee;
    if (!Number.isSafeInteger(total) || total > 2_147_483_647) {
      return { error: "The order total is too high to process. Please contact the store for help.", code: 422 };
    }
    const [order] = await tx<{ id: string }[]>`
      insert into orders (user_id, subtotal, delivery_fee, total, status, payment_status, delivery)
      values (${userId}, ${subtotal}, ${deliveryFee}, ${total}, 'pending', 'unpaid', ${tx.json(delivery)})
      returning id
    `;
    for (const [index, item] of items.entries()) {
      await tx`update products set stock = stock - ${item.qty} where id = ${item.productId}`;
      await tx`
        insert into order_items (order_id, line_no, product_id, name, price, qty)
        values (${order.id}, ${index + 1}, ${item.productId}, ${item.name}, ${item.price}, ${item.qty})
      `;
    }
    await tx`insert into order_events (order_id, text) values (${order.id}, 'Order placed.')`;
    return { id: order.id };
  });
}

export async function cancelOrder(id: string, userId: string): Promise<"done" | "missing" | "state"> {
  if (!isUuid(id) || !isUuid(userId)) return "missing";
  return sql.begin(async (tx) => {
    const [order] = await tx<{ status: OrderStatus; paymentStatus: PaymentStatus }[]>`
      select status, payment_status from orders where id = ${id} and user_id = ${userId} for update
    `;
    if (!order) return "missing";
    if (order.status !== "pending" || order.paymentStatus === "approved") return "state";
    const items = await tx<{ productId: string; qty: number }[]>`select product_id, qty from order_items where order_id = ${id}`;
    for (const item of items) await tx`update products set stock = stock + ${item.qty} where id = ${item.productId}`;
    await tx`update orders set status = 'cancelled', updated_at = now() where id = ${id}`;
    await tx`insert into order_events (order_id, text) values (${id}, 'The client cancelled the order.')`;
    return "done";
  });
}

export async function submitPayment(
  id: string,
  userId: string,
  senderName: string,
  receipt?: string,
): Promise<"done" | "state"> {
  if (!isUuid(id) || !isUuid(userId)) return "state";
  return sql.begin(async (tx) => {
    const [order] = await tx<{ status: OrderStatus; paymentStatus: PaymentStatus }[]>`
      select status, payment_status from orders where id = ${id} and user_id = ${userId} for update
    `;
    if (
      !order ||
      order.status === "declined" ||
      order.status === "cancelled" ||
      order.paymentStatus === "approved" ||
      order.paymentStatus === "submitted"
    ) return "state";
    await tx`
      update orders
      set payment_status = 'submitted', payment_sender_name = ${senderName}, payment_receipt = ${receipt ?? null},
          payment_submitted_at = now(), payment_approved_at = null, payment_note = null, updated_at = now()
      where id = ${id}
    `;
    await tx`insert into order_events (order_id, text) values (${id}, 'The client reported a bank transfer.')`;
    return "done";
  });
}

type AdminAction =
  | { action: "accept" }
  | { action: "decline" }
  | { action: "confirm_payment" }
  | { action: "reject_payment"; note: string }
  | { action: "set_status"; status: "out_for_delivery" | "delivered" };

export async function adminAct(id: string, action: AdminAction): Promise<{ ok: true } | { error: string; code: number }> {
  if (!isUuid(id)) return { error: "Order not found.", code: 404 };
  return sql.begin(async (tx) => {
    const [order] = await tx<{ status: OrderStatus; paymentStatus: PaymentStatus }[]>`
      select status, payment_status from orders where id = ${id} for update
    `;
    if (!order) return { error: "Order not found.", code: 404 };
    const closed = order.status === "declined" || order.status === "cancelled";
    const stateError = { error: "This order has changed and can no longer take that action.", code: 409 };

    if (action.action === "accept") {
      if (order.status !== "pending") return stateError;
      await tx`update orders set status = 'accepted', updated_at = now() where id = ${id}`;
      await tx`insert into order_events (order_id, text) values (${id}, 'Whunmie accepted the order.')`;
    } else if (action.action === "decline") {
      if (order.status !== "pending" || order.paymentStatus === "approved") return stateError;
      const items = await tx<{ productId: string; qty: number }[]>`select product_id, qty from order_items where order_id = ${id}`;
      for (const item of items) await tx`update products set stock = stock + ${item.qty} where id = ${item.productId}`;
      await tx`update orders set status = 'declined', updated_at = now() where id = ${id}`;
      await tx`insert into order_events (order_id, text) values (${id}, 'Whunmie declined the order.')`;
    } else if (action.action === "confirm_payment") {
      if (closed || order.paymentStatus === "approved") return stateError;
      await tx`
        update orders set payment_status = 'approved', payment_approved_at = now(), payment_note = null, updated_at = now()
        where id = ${id}
      `;
      await tx`insert into order_events (order_id, text) values (${id}, 'Whunmie approved the payment.')`;
    } else if (action.action === "reject_payment") {
      if (closed || order.paymentStatus !== "submitted") return stateError;
      await tx`
        update orders set payment_status = 'rejected', payment_note = ${action.note}, updated_at = now()
        where id = ${id}
      `;
      await tx`insert into order_events (order_id, text) values (${id}, ${`Payment not confirmed: ${action.note}`})`;
    } else {
      if (closed || order.paymentStatus !== "approved") return stateError;
      if (action.status === "out_for_delivery") {
        if (order.status !== "accepted") return stateError;
        await tx`update orders set status = 'out_for_delivery', updated_at = now() where id = ${id}`;
        await tx`insert into order_events (order_id, text) values (${id}, 'The order is out for delivery.')`;
      } else {
        if (order.status !== "accepted" && order.status !== "out_for_delivery") return stateError;
        await tx`update orders set status = 'delivered', updated_at = now() where id = ${id}`;
        await tx`insert into order_events (order_id, text) values (${id}, 'The order was delivered.')`;
      }
    }
    return { ok: true };
  });
}
