import type { TransactionSql } from "postgres";
import { isUuid, iso, slugify, sql, type Category, type Product } from "../db";

type ProductInput = Omit<Product, "id" | "slug" | "createdAt" | "image" | "images"> & { image?: string | null; images?: string[] | null };
type ProductRow = Omit<Product, "createdAt" | "image" | "images"> & { createdAt: Date | string; image: string | null; images: string[] | null };

function product(row: ProductRow): Product {
  const { createdAt, image, images, ...rest } = row;
  const gallery = images?.length ? images : image ? [image] : [];
  return { ...rest, ...(gallery[0] ? { image: gallery[0] } : {}), images: gallery, createdAt: iso(createdAt) };
}

export async function listFeatured(limit = 8): Promise<Product[]> {
  const rows = await sql<ProductRow[]>`
    select id, slug, name, category, description, price, stock, tone, icon, image, images, featured, active, created_at
    from products
    where active and featured
    order by created_at desc, name asc
    limit ${Math.max(0, Math.min(40, Math.floor(limit)))}
  `;
  return rows.map(product);
}

export async function listShopProducts(options: { category?: Category; q?: string; sort?: string; limit?: number } = {}): Promise<Product[]> {
  const categoryFilter = options.category ? sql`and category = ${options.category}` : sql``;
  const query = options.q?.trim().slice(0, 100);
  const searchFilter = query
    ? sql`and (name ilike ${`%${query}%`} or description ilike ${`%${query}%`})`
    : sql``;
  const orderBy =
    options.sort === "newest" ? sql`created_at desc, name asc`
      : options.sort === "price-asc" ? sql`price asc, name asc`
        : options.sort === "price-desc" ? sql`price desc, name asc`
          : sql`featured desc, created_at desc, name asc`;
  const limitFilter = options.limit === undefined
    ? sql``
    : sql`limit ${Math.max(0, Math.min(40, Math.floor(options.limit)))}`;
  const rows = await sql<ProductRow[]>`
    select id, slug, name, category, description, price, stock, tone, icon, image, images, featured, active, created_at
    from products
    where active ${categoryFilter} ${searchFilter}
    order by ${orderBy}
    ${limitFilter}
  `;
  return rows.map(product);
}

export async function getShopProduct(slug: string): Promise<Product | null> {
  const [row] = await sql<ProductRow[]>`
    select id, slug, name, category, description, price, stock, tone, icon, image, images, featured, active, created_at
    from products where slug = ${slug} and active limit 1
  `;
  return row ? product(row) : null;
}

export async function listRelated(category: Category, excludeId: string, limit = 4): Promise<Product[]> {
  const rows = await sql<ProductRow[]>`
    select id, slug, name, category, description, price, stock, tone, icon, image, images, featured, active, created_at
    from products
    where active and category = ${category} and id <> ${excludeId}
    order by featured desc, created_at desc
    limit ${Math.max(0, Math.min(20, Math.floor(limit)))}
  `;
  return rows.map(product);
}

export async function listAllProducts(): Promise<Product[]> {
  const rows = await sql<ProductRow[]>`
    select id, slug, name, category, description, price, stock, tone, icon, image, images, featured, active, created_at
    from products order by created_at desc, name asc
  `;
  return rows.map(product);
}

export async function getProductById(id: string): Promise<Product | null> {
  if (!isUuid(id)) return null;
  const [row] = await sql<ProductRow[]>`
    select id, slug, name, category, description, price, stock, tone, icon, image, images, featured, active, created_at
    from products where id = ${id} limit 1
  `;
  return row ? product(row) : null;
}

export async function listLowStock(limit = 5): Promise<Product[]> {
  const rows = await sql<ProductRow[]>`
    select id, slug, name, category, description, price, stock, tone, icon, image, images, featured, active, created_at
    from products
    where active and stock <= 5
    order by stock asc, name asc
    limit ${Math.max(0, Math.min(50, Math.floor(limit)))}
  `;
  return rows.map(product);
}

async function unusedSlug(tx: TransactionSql, name: string, exceptId?: string) {
  const base = slugify(name) || "product";
  await tx`select pg_advisory_xact_lock(hashtext(${base}))`;
  let candidate = base;
  let suffix = 2;
  for (;;) {
    const [existing] = exceptId
      ? await tx`select id from products where slug = ${candidate} and id <> ${exceptId} limit 1`
      : await tx`select id from products where slug = ${candidate} limit 1`;
    if (!existing) return candidate;
    candidate = `${base}-${suffix++}`;
  }
}

export async function createProduct(input: ProductInput): Promise<Product> {
  const images = input.images ?? (input.image ? [input.image] : []);
  const image = images[0] ?? null;
  return sql.begin(async (tx) => {
    const slug = await unusedSlug(tx, input.name);
    const [row] = await tx<ProductRow[]>`
            insert into products (slug, name, category, description, price, stock, tone, icon, image, images, featured, active)
      values (${slug}, ${input.name}, ${input.category}, ${input.description}, ${input.price}, ${input.stock},
              ${input.tone}, ${input.icon}, ${image}, ${images}, ${input.featured}, ${input.active})
            returning id, slug, name, category, description, price, stock, tone, icon, image, images, featured, active, created_at
    `;
    return product(row);
  });
}

export async function updateProduct(id: string, input: ProductInput): Promise<{ removedImages: string[] } | null> {
  if (!isUuid(id)) return null;
  const images = input.images ?? (input.image ? [input.image] : []);
  const image = images[0] ?? null;
  return sql.begin(async (tx) => {
    const [before] = await tx<{ image: string | null; images: string[] | null }[]>`select image, images from products where id = ${id} for update`;
    if (!before) return null;
    const previousImages = before.images?.length ? before.images : before.image ? [before.image] : [];
    const slug = await unusedSlug(tx, input.name, id);
    const [updated] = await tx<{ image: string | null }[]>`
      update products
      set slug = ${slug}, name = ${input.name}, category = ${input.category}, description = ${input.description},
          price = ${input.price}, stock = ${input.stock}, tone = ${input.tone}, icon = ${input.icon},
          image = ${image}, images = ${images}, featured = ${input.featured}, active = ${input.active}
      where id = ${id}
      returning image
    `;
    if (!updated) return null;
    return { removedImages: previousImages.filter((previous) => !images.includes(previous)) };
  });
}

export async function deleteProduct(id: string): Promise<{ hidden: boolean; images: string[] } | null> {
  if (!isUuid(id)) return null;
  return sql.begin(async (tx) => {
    const [existing] = await tx<{ image: string | null; images: string[] | null }[]>`select image, images from products where id = ${id} for update`;
    if (!existing) return null;
    const images = existing.images?.length ? existing.images : existing.image ? [existing.image] : [];
    const [usage] = await tx<{ used: boolean }[]>`
      select exists(select 1 from order_items where product_id = ${id}) as used
    `;
    if (usage.used) {
      await tx`update products set active = false where id = ${id}`;
      return { hidden: true, images };
    }
    await tx`delete from products where id = ${id}`;
    return { hidden: false, images };
  });
}
