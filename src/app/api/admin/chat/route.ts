import { needAdmin, ok } from "@/lib/api";
import { listInbox } from "@/lib/data/chat";
import { readSettings } from "@/lib/data/settings";
import { availability } from "@/lib/presence";

/** Inbox: one row per client who has written, newest conversation first. */
export async function GET() {
  const auth = await needAdmin();
  if (auth.error) return auth.error;
  const [threads, settings] = await Promise.all([listInbox(), readSettings()]);
  const { available, reason } = availability(settings.chat, settings.adminLastSeen);
  return ok({
    threads,
    presence: { available, reason, manualAway: settings.chat.manualAway, autoReply: settings.chat.autoReply },
  });
}
