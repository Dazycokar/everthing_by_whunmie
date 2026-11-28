import "./env";
import fs from "node:fs";
import path from "node:path";
import { closeDb, isUuid, sql } from "../src/lib/db";
import { putFile } from "../src/lib/storage";

/**
 * Moves data from the old version of the store (data/db.json and data/uploads) into the database.
 *   npm run db:import              reads ./data
 *   npm run db:import -- ./backup  reads another folder
 * Only runs into an EMPTY database (no users, products or orders), so it cannot create duplicates.
 * Run `npm run db:migrate` first.
 */
type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

const MIME: Record<string, string> = {
  jpg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};

async function main() {
  const dir = path.resolve(process.argv[2] ?? "data");
  const file = path.join(dir, "db.json");
  if (!fs.existsSync(file)) throw new Error(`Could not find ${file}. Pass the folder that holds db.json.`);
  const old: Json = JSON.parse(fs.readFileSync(file, "utf8"));

  const [{ n }] = await sql<{ n: number }[]>`
    select (select count(*) from users) + (select count(*) from products) + (select count(*) from orders) as n`.then((r) => [{ n: Number(r[0].n) }]);
  if (n > 0) throw new Error("The database already has data. Import only runs into an empty database.");

  // Old ids that are not UUIDs get a new one, used everywhere they are referenced.
  const ids = new Map<string, string>();
  const id = (old: string) => (isUuid(old) ? old : (ids.get(old) ?? ids.set(old, crypto.randomUUID()).get(old)!));

  const users: Json[] = old.users ?? [];
  const products: Json[] = old.products ?? [];
  const orders: Json[] = old.orders ?? [];
  const messages: Json[] = old.messages ?? [];
  const userIds = new Set(users.map((u) => u.id));
  const productIds = new Set(products.map((p) => p.id));

  const counts = await sql.begin(async (tx) => {
    for (const u of users) {
      await tx`insert into users (id, name, email, phone, address, password_hash, role, created_at)
               values (${id(u.id)}, ${u.name}, ${String(u.email).toLowerCase()}, ${u.phone ?? ""}, ${u.address ?? ""}, ${u.passwordHash}, ${u.role}, ${u.createdAt})`;
    }
    for (const p of products) {
      await tx`insert into products (id, slug, name, category, description, price, stock, tone, icon, image, featured, active, created_at)
               values (${id(p.id)}, ${p.slug}, ${p.name}, ${p.category}, ${p.description ?? ""}, ${p.price}, ${p.stock}, ${p.tone}, ${p.icon},
                       ${p.image ?? null}, ${!!p.featured}, ${p.active !== false}, ${p.createdAt})`;
    }
    // Keep the original order numbers (EW-1001 ...).
    let skipped = 0;
    for (const o of [...orders].sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)))) {
      if (!userIds.has(o.userId) || o.items.some((i: Json) => !productIds.has(i.productId))) { skipped++; continue; }
      const pay = o.payment ?? {};
      await tx`insert into orders (id, number, user_id, subtotal, delivery_fee, total, status, payment_status, payment_sender_name, payment_receipt,
                                   payment_submitted_at, payment_approved_at, payment_note, delivery, created_at, updated_at)
               values (${id(o.id)}, ${o.number}, ${id(o.userId)}, ${o.subtotal}, ${o.deliveryFee}, ${o.total}, ${o.status}, ${pay.status ?? "unpaid"},
                       ${pay.senderName ?? null}, ${pay.receipt ?? null}, ${pay.submittedAt ?? null}, ${pay.approvedAt ?? null}, ${pay.note ?? null},
                       ${tx.json(o.delivery)}, ${o.createdAt}, ${o.updatedAt ?? o.createdAt})`;
      for (const [n, i] of o.items.entries()) {
        await tx`insert into order_items (order_id, line_no, product_id, name, price, qty) values (${id(o.id)}, ${n + 1}, ${id(i.productId)}, ${i.name}, ${i.price}, ${i.qty})`;
      }
      for (const h of o.history ?? []) await tx`insert into order_events (order_id, at, text) values (${id(o.id)}, ${h.at}, ${h.text})`;
    }
    for (const m of messages) {
      if (!userIds.has(m.userId)) continue;
      await tx`insert into messages (id, user_id, sender, body, attachment, auto, created_at, read_by_admin, read_by_client)
               values (${id(m.id)}, ${id(m.userId)}, ${m.from}, ${m.text ?? ""}, ${m.attachment ? tx.json(m.attachment) : null}, ${!!m.auto},
                       ${m.createdAt}, ${!!m.readByAdmin}, ${!!m.readByClient})`;
    }
    if (old.settings) {
      const s = old.settings;
      await tx`update settings set store_name = ${s.storeName}, bank_name = ${s.bankName}, account_name = ${s.accountName},
                 account_number = ${s.accountNumber}, delivery_fee = ${s.deliveryFee}, phone = ${s.phone ?? ""}, chat = ${tx.json(s.chat ?? {})} where id = 1`;
    }
    const last = Number(old.counters?.order ?? 1000);
    await tx`select setval('order_number_seq', ${Math.max(last, 1000)})`;
    return { skipped };
  });

  // Uploaded files (product photos, receipts, chat files).
  let files = 0;
  const uploads = path.join(dir, "uploads");
  if (fs.existsSync(uploads)) {
    for (const name of fs.readdirSync(uploads)) {
      const ext = name.split(".").pop() ?? "";
      if (!/^[prc]-[a-f0-9]{24}\./.test(name) || !(ext in MIME)) continue;
      await putFile(name, fs.readFileSync(path.join(uploads, name)), MIME[ext]);
      files++;
    }
  }

  console.log(`Imported ${users.length} users, ${products.length} products, ${orders.length - counts.skipped} orders, ${messages.length} messages and ${files} files.`);
  if (counts.skipped) console.log(`Skipped ${counts.skipped} orders that pointed at a missing user or product.`);
}

main()
  .catch((err) => {
    console.error("\nImport failed:", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(closeDb);
