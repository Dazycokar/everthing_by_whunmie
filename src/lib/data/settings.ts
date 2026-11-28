import { defaultChat, sql, type ChatSettings, type Settings } from "../db";

interface SettingsRow {
  storeName: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  deliveryFee: number;
  phone: string;
  chat: Partial<ChatSettings> | null;
  adminLastSeen: Date | null;
}

export type SettingsWithPresence = Settings & { adminLastSeen: Date | null };

function normalizeChat(value: Partial<ChatSettings> | null): ChatSettings {
  return { ...defaultChat, ...value, days: value?.days ? [...value.days] : [...defaultChat.days] };
}

export async function readSettings(): Promise<SettingsWithPresence> {
  const [row] = await sql<SettingsRow[]>`
    select store_name, bank_name, account_name, account_number, delivery_fee, phone, chat, admin_last_seen
    from settings where id = 1 limit 1
  `;
  if (!row) throw new Error("Store settings are missing. Run the database migrations to create the settings row.");
  return {
    storeName: row.storeName,
    bankName: row.bankName,
    accountName: row.accountName,
    accountNumber: row.accountNumber,
    deliveryFee: Number(row.deliveryFee),
    phone: row.phone,
    chat: normalizeChat(row.chat),
    adminLastSeen: row.adminLastSeen,
  };
}

export async function updateSettings(input: {
  storeName: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  deliveryFee: number;
  phone: string;
  chat?: Omit<ChatSettings, "manualAway">;
}): Promise<void> {
  await sql.begin(async (tx) => {
    const [row] = await tx<{ chat: Partial<ChatSettings> | null }[]>`select chat from settings where id = 1 for update`;
    if (!row) throw new Error("Store settings are missing. Run the database migrations first.");
    const currentChat = normalizeChat(row.chat);
    const nextChat = input.chat ? { ...currentChat, ...input.chat, manualAway: currentChat.manualAway } : currentChat;
    const days = [...new Set(nextChat.days)];
    await tx`
      update settings
      set store_name = ${input.storeName}, bank_name = ${input.bankName}, account_name = ${input.accountName},
          account_number = ${input.accountNumber}, delivery_fee = ${input.deliveryFee}, phone = ${input.phone},
          chat = ${tx.json({ ...nextChat, days })}
      where id = 1
    `;
  });
}

export async function setManualAway(away: boolean): Promise<void> {
  const rows = await sql`
    update settings
    set chat = jsonb_set(coalesce(chat, '{}'::jsonb), '{manualAway}', to_jsonb(${away}::boolean), true)
    where id = 1 returning id
  `;
  if (!rows.length) throw new Error("Store settings are missing. Run the database migrations first.");
}

export async function touchAdminSeen(): Promise<void> {
  const rows = await sql`update settings set admin_last_seen = now() where id = 1 returning id`;
  if (!rows.length) throw new Error("Store settings are missing. Run the database migrations first.");
}
