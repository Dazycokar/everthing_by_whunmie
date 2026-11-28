import { availability } from "../presence";
import { defaultChat, isUuid, iso, sql, type Attachment, type ChatSettings, type Message } from "../db";

export type ChatMessage = Pick<Message, "id" | "from" | "text" | "attachment" | "auto" | "createdAt">;

interface MessageRow {
  id: string;
  sender: "client" | "admin";
  body: string;
  attachment: Attachment | null;
  auto: boolean;
  createdAt: Date | string;
}

function message(row: MessageRow): ChatMessage {
  return {
    id: row.id,
    from: row.sender,
    text: row.body,
    ...(row.attachment ? { attachment: row.attachment } : {}),
    ...(row.auto ? { auto: true } : {}),
    createdAt: iso(row.createdAt),
  };
}

export function previewText(text: string, attachment?: Attachment | null): string {
  const clean = text.trim();
  if (clean) return clean.length > 100 ? `${clean.slice(0, 97)}…` : clean;
  if (!attachment) return "";
  return attachment.kind === "image" ? "Photo" : `Attachment: ${attachment.originalName}`;
}

export async function readThread(userId: string, reader: "client" | "admin", after?: string | null): Promise<ChatMessage[]> {
  if (!isUuid(userId)) return [];
  if (reader === "admin") {
    await sql`update messages set read_by_admin = true where user_id = ${userId} and sender = 'client' and not read_by_admin`;
  } else {
    await sql`update messages set read_by_client = true where user_id = ${userId} and sender = 'admin' and not read_by_client`;
  }
  const timestamp = after && Number.isFinite(Date.parse(after)) ? new Date(after).toISOString() : null;
  const rows = timestamp
    ? await sql<MessageRow[]>`
        select id, sender, body, attachment, auto, created_at
        from messages where user_id = ${userId} and created_at >= ${timestamp}
        order by created_at asc, id asc
      `
    : await sql<MessageRow[]>`
        select id, sender, body, attachment, auto, created_at
        from messages where user_id = ${userId}
        order by created_at asc, id asc
      `;
  return rows.map(message);
}

export async function readRecentThread(userId: string, limit = 12): Promise<ChatMessage[]> {
  if (!isUuid(userId)) return [];
  const rows = await sql<MessageRow[]>`
    select id, sender, body, attachment, auto, created_at
    from (
      select id, sender, body, attachment, auto, created_at
      from messages where user_id = ${userId}
      order by created_at desc, id desc limit ${limit}
    ) recent
    order by created_at asc, id asc
  `;
  return rows.map(message);
}

export async function createMessage(
  userId: string,
  from: "client" | "admin",
  text: string,
  attachment?: Attachment,
): Promise<ChatMessage[]> {
  if (!isUuid(userId)) throw new Error("Cannot create a message for an invalid user id.");
  return sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(hashtext(${userId}))`;
    const [created] = await tx<MessageRow[]>`
      insert into messages (user_id, sender, body, attachment, read_by_admin, read_by_client, created_at)
      values (
        ${userId}, ${from}, ${text}, ${attachment ? tx.json(attachment) : null},
        ${from === "admin"}, ${from === "client"},
        greatest(clock_timestamp(), coalesce(
          (select max(created_at) + interval '1 millisecond' from messages where user_id = ${userId}),
          clock_timestamp()
        ))
      )
      returning id, sender, body, attachment, auto, created_at
    `;
    const result = [message(created)];

    if (from !== "client") return result;
    const [settings] = await tx<{ chat: Partial<ChatSettings> | null; adminLastSeen: Date | null }[]>`
      select chat, admin_last_seen from settings where id = 1
    `;
    if (!settings) throw new Error("Store settings are missing. Run the database migrations first.");
    const chat: ChatSettings = { ...defaultChat, ...settings.chat, days: settings.chat?.days ?? defaultChat.days };
    if (!chat.autoReply || availability(chat, settings.adminLastSeen).available) return result;

    const [recent] = await tx<{ lastAuto: Date | null; lastAdmin: Date | null }[]>`
      select max(created_at) filter (where auto) as "lastAuto",
             max(created_at) filter (where sender = 'admin' and not auto) as "lastAdmin"
      from messages where user_id = ${userId}
    `;
    const lastAutoAt = recent.lastAuto?.getTime();
    const adminRepliedAfter = !!lastAutoAt && !!recent.lastAdmin && recent.lastAdmin.getTime() > lastAutoAt;
    const replyWindowElapsed = !lastAutoAt || Date.now() - lastAutoAt >= 6 * 60 * 60 * 1000;
    if (!adminRepliedAfter && !replyWindowElapsed) return result;

    const [automatic] = await tx<MessageRow[]>`
      insert into messages (user_id, sender, body, auto, read_by_admin, read_by_client, created_at)
      values (
        ${userId}, 'admin', ${chat.awayMessage}, true, true, false,
        greatest(clock_timestamp(), coalesce(
          (select max(created_at) + interval '1 millisecond' from messages where user_id = ${userId}),
          clock_timestamp()
        ))
      )
      returning id, sender, body, attachment, auto, created_at
    `;
    result.push(message(automatic));
    return result;
  });
}

export async function createAutomaticReply(userId: string, text: string): Promise<ChatMessage> {
  if (!isUuid(userId)) throw new Error("Cannot create a message for an invalid user id.");
  const [created] = await sql<MessageRow[]>`
    insert into messages (user_id, sender, body, auto, read_by_admin, read_by_client, created_at)
    values (
      ${userId}, 'admin', ${text}, true, true, false,
      greatest(clock_timestamp(), coalesce(
        (select max(created_at) + interval '1 millisecond' from messages where user_id = ${userId}),
        clock_timestamp()
      ))
    )
    returning id, sender, body, attachment, auto, created_at
  `;
  return message(created);
}

export async function listInbox(): Promise<{
  userId: string;
  name: string;
  email: string;
  last: string;
  lastAt: string;
  unread: number;
  from: "client" | "admin";
}[]> {
  const rows = await sql<{
    userId: string;
    name: string;
    email: string;
    lastText: string;
    attachment: Attachment | null;
    lastAt: Date | string;
    unread: number;
    from: "client" | "admin";
  }[]>`
    select u.id as user_id, u.name, u.email, latest.body as last_text, latest.attachment,
           latest.created_at as last_at, latest.sender as "from",
           (select count(*)::int from messages unread
            where unread.user_id = u.id and unread.sender = 'client' and not unread.read_by_admin) as unread
    from users u
    join lateral (
      select body, attachment, sender, created_at
      from messages where user_id = u.id
      order by created_at desc, id desc limit 1
    ) latest on true
    where u.role = 'client'
      and exists (select 1 from messages first_message where first_message.user_id = u.id and first_message.sender = 'client')
    order by latest.created_at desc, u.name asc
  `;
  return rows.map((row) => ({
    userId: row.userId,
    name: row.name,
    email: row.email,
    last: previewText(row.lastText, row.attachment),
    lastAt: iso(row.lastAt),
    unread: Number(row.unread),
    from: row.from,
  }));
}

export async function unreadForAdmin(): Promise<number> {
  const [row] = await sql<{ count: number }[]>`
    select count(*)::int as count from messages where sender = 'client' and not read_by_admin
  `;
  return Number(row.count);
}

export async function unreadForClient(userId: string): Promise<number> {
  if (!isUuid(userId)) return 0;
  const [row] = await sql<{ count: number }[]>`
    select count(*)::int as count from messages
    where user_id = ${userId} and sender = 'admin' and not read_by_client
  `;
  return Number(row.count);
}

export async function attachmentOwner(name: string): Promise<{ userId: string; originalName: string } | null> {
  const [row] = await sql<{ userId: string; originalName: string }[]>`
    select user_id, attachment ->> 'originalName' as original_name
    from messages where attachment ->> 'name' = ${name} limit 1
  `;
  return row ?? null;
}
