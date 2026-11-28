import { fail, needUser, ok } from "@/lib/api";
import { generateAiReply, readChatInput, readThread, sendMessage } from "@/lib/chat";
import { readSettings } from "@/lib/data/settings";
import { publicPresence } from "@/lib/presence";
import { sendWhatsAppAlert } from "@/lib/whatsapp";

export async function GET(req: Request) {
  const auth = await needUser();
  if (auth.error) return auth.error;
  const after = new URL(req.url).searchParams.get("after");
  const [messages, settings] = await Promise.all([readThread(auth.user.id, "client", after), readSettings()]);
  return ok({ messages, presence: publicPresence(settings.chat, settings.adminLastSeen) });
}

/** Accepts JSON { text } or a form with text and an optional file. */
export async function POST(req: Request) {
  const auth = await needUser();
  if (auth.error) return auth.error;
  if (auth.user.role === "admin") return fail("Use the admin inbox to reply to clients.", 403);
  const input = await readChatInput(req);
  if ("error" in input) return input.error;
  const result = await sendMessage(auth.user.id, "client", input);
  if ("error" in result) return result.error;
  const [aiReply] = await Promise.all([
    input.text ? generateAiReply(auth.user.id) : Promise.resolve(null),
    sendWhatsAppAlert(`New message from ${auth.user.name}. Review it in Admin > Messages.`),
  ]);
  return ok({ messages: aiReply ? [...result.messages, aiReply] : result.messages }, 201);
}
