import postgres from "postgres";

/* ------------------------------------------------------------------ */
/* Types shared by the whole app                                       */
/* ------------------------------------------------------------------ */

export type Role = "client" | "admin";
export type Category = "kitchen" | "appliances" | "decor";
export type Tone = "glaze" | "deep" | "marigold" | "porcelain" | "sky";
export type OrderStatus = "pending" | "accepted" | "out_for_delivery" | "delivered" | "declined" | "cancelled";
export type PaymentStatus = "unpaid" | "submitted" | "approved" | "rejected";

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  passwordHash: string;
  role: Role;
  createdAt: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: Category;
  description: string;
  price: number; // whole naira
  stock: number;
  tone: Tone;
  icon: string;
  image?: string; // file name served from /api/files/<name>
  images?: string[];
  featured: boolean;
  active: boolean;
  createdAt: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  qty: number;
}

export interface Order {
  id: string;
  number: string; // EW-1001
  userId: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  status: OrderStatus;
  payment: {
    status: PaymentStatus;
    senderName?: string;
    receipt?: string; // private file name
    submittedAt?: string;
    approvedAt?: string;
    note?: string; // admin note when a payment is rejected
  };
  delivery: { name: string; phone: string; address: string; city: string; notes?: string };
  history: { at: string; text: string }[];
  createdAt: string;
  updatedAt: string;
}

export interface Attachment {
  name: string; // stored file name, served from /api/files/<name> to the two people in the chat
  originalName: string; // what the sender called it
  kind: "image" | "file";
  size: number;
}

export interface Message {
  id: string;
  userId: string; // the client whose conversation this belongs to
  from: "client" | "admin";
  text: string; // may be empty when the message is only an attachment
  attachment?: Attachment;
  auto?: boolean; // true for the automatic away reply
  createdAt: string;
  readByAdmin: boolean;
  readByClient: boolean;
}

export interface ChatSettings {
  autoReply: boolean; // send the away message when Whunmie is not available
  awayMessage: string;
  useHours: boolean; // only count as available during the hours below (Lagos time)
  openTime: string; // "09:00"
  closeTime: string; // "18:00"
  days: number[]; // 0 = Sunday ... 6 = Saturday
  manualAway: boolean; // Whunmie pressed "I'm away"
}

export const defaultChat: ChatSettings = {
  autoReply: true,
  awayMessage:
    "Hi, thanks for your message. Whunmie is not online right now and will reply as soon as she is back. Your message is saved here, so you do not need to send it again.",
  useHours: false,
  openTime: "09:00",
  closeTime: "18:00",
  days: [1, 2, 3, 4, 5, 6],
  manualAway: false,
};

export interface Settings {
  storeName: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  deliveryFee: number;
  phone: string;
  chat: ChatSettings;
}

export type SafeUser = Omit<User, "passwordHash">;
export const toSafeUser = ({ passwordHash: _omit, ...rest }: User): SafeUser => rest;

/* ------------------------------------------------------------------ */
/* Database connection (Supabase Postgres)                             */
/* ------------------------------------------------------------------ */

const g = globalThis as unknown as { __whunmiSql?: postgres.Sql };

function connect(): postgres.Sql {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Copy .env.example to .env.local and paste your Supabase connection string (Supabase dashboard > Connect).",
    );
  }
  let host: string;
  try {
    host = new URL(url).hostname;
  } catch {
    throw new Error(
      "DATABASE_URL is not a valid connection string. If your database password contains symbols such as @ # / or ?, replace each one with its percent code (for example @ becomes %40).",
    );
  }
  const local = ["localhost", "127.0.0.1", "::1"].includes(host);
  return postgres(url, {
    // On serverless hosts every instance opens its own pool, so keep it small and use Supabase's pooler (port 6543).
    max: Number(process.env.DATABASE_POOL_MAX) || 5,
    // Supabase's transaction pooler does not support prepared statements.
    prepare: false,
    // Supabase requires encrypted connections. Only a database on this same machine may skip it.
    ssl: local ? false : "require",
    idle_timeout: 20,
    connect_timeout: 15,
    // snake_case columns in SQL come back as camelCase fields in code.
    transform: postgres.camel,
    onnotice: () => undefined,
  });
}

function client(): postgres.Sql {
  return (g.__whunmiSql ??= connect());
}

/**
 * The database. It connects on first use, so importing this file (during `next build`, say)
 * never needs a database. Inside `sql.begin(async (tx) => ...)` always use `tx`, never `sql`.
 */
export const sql = new Proxy(function () {} as unknown as postgres.Sql, {
  get(_target, prop) {
    const c = client() as unknown as Record<PropertyKey, unknown>;
    const value = c[prop];
    return typeof value === "function" ? (value as (...a: unknown[]) => unknown).bind(c) : value;
  },
  apply(_target, _this, args) {
    return (client() as unknown as (...a: unknown[]) => unknown)(...args);
  },
});

/** Closes the connection pool. Scripts call this so the process can exit. */
export async function closeDb() {
  const c = g.__whunmiSql;
  g.__whunmiSql = undefined;
  if (c) await c.end({ timeout: 5 });
}

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Ids from the address bar or a request body must be checked before they reach a uuid column. */
export const isUuid = (value: unknown): value is string => typeof value === "string" && UUID.test(value);

export const iso = (value: Date | string) => new Date(value).toISOString();
export const isoOrUndef = (value: Date | string | null | undefined) => (value ? iso(value) : undefined);

export function slugify(input: string) {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}
