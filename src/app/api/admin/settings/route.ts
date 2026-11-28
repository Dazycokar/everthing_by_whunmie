import { body, needAdmin, ok } from "@/lib/api";
import { updateSettings } from "@/lib/data/settings";
import { settingsSchema } from "@/lib/schemas";

export async function PUT(req: Request) {
  const auth = await needAdmin();
  if (auth.error) return auth.error;
  const parsed = await body(req, settingsSchema);
  if (parsed.error) return parsed.error;
  const d = parsed.data;
  // "I'm away" is changed from the messages page, so saving this form never touches it.
  await updateSettings({ ...d, chat: d.chat ? { ...d.chat, days: [...new Set(d.chat.days)] } : undefined });
  return ok({ ok: true });
}
