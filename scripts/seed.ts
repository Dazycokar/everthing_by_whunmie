import "./env";
import bcrypt from "bcryptjs";
import { closeDb, sql } from "../src/lib/db";
import { seedProducts } from "../src/lib/seed-products";

/**
 * Creates the admin account and, on an empty shop, the sample products.
 * Safe to run again: it never overwrites an existing admin or product.
 *   ADMIN_EMAIL and ADMIN_PASSWORD come from .env.local.   Add --no-products to skip the sample products.
 */
async function main() {
  const email = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? "";
  if (!email) throw new Error("Set ADMIN_EMAIL in .env.local first.");

  const [existing] = await sql<{ id: string }[]>`select id from users where lower(email) = ${email}`;
  if (existing) {
    console.log(`Admin ${email} already exists. Left as it is.`);
  } else {
    if (password.length < 10) throw new Error("Set ADMIN_PASSWORD in .env.local (at least 10 characters).");
    const hash = await bcrypt.hash(password, 10);
    await sql`insert into users (name, email, phone, password_hash, role) values ('Whunmie', ${email}, '', ${hash}, 'admin')`;
    console.log(`Created admin ${email}. You can remove ADMIN_PASSWORD from .env.local now.`);
  }

  if (process.argv.includes("--no-products")) return;
  const [{ n }] = await sql<{ n: number }[]>`select count(*)::int as n from products`;
  if (n > 0) {
    console.log(`Shop already has ${n} products. Sample products skipped.`);
    return;
  }
  for (const p of seedProducts) {
    await sql`
      insert into products (slug, name, category, description, price, stock, tone, icon, featured, active)
      values (${p.slug}, ${p.name}, ${p.category}, ${p.description}, ${p.price}, ${p.stock}, ${p.tone}, ${p.icon}, ${p.featured}, true)
      on conflict (slug) do nothing`;
  }
  console.log(`Added ${seedProducts.length} sample products. Edit or delete them in the admin area.`);
}

main()
  .catch((err) => {
    console.error("\nSeed failed:", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(closeDb);
