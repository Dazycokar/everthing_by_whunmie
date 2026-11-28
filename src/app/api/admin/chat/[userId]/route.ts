import { fail, needAdmin, ok } from "@/lib/api";
import { readChatInput, readThread, sendMessage } from "@/lib/chat";
import { getClient } from "@/lib/data/users";

const clientExists = async (userId: string) => !!(await getClient(userId));

export async function GET(req: Request, ctx: { params: Promise<{ userId: string }> }) {
  const auth = await needAdmin();
  if (auth.error) return auth.error;
  const { userId } = await ctx.params;
  if (!(await clientExists(userId))) return fail("Client not found.", 404);
  const after = new URL(req.url).searchParams.get("after");
  return ok({ messages: await readThread(userId, "admin", after) });
}

/** Accepts JSON { text } or a form with text and an optional file. */
export async function POST(req: Request, ctx: { params: Promise<{ userId: string }> }) {
  const auth = await needAdmin();
  if (auth.error) return auth.error;
  const { userId } = await ctx.params;
  if (!(await clientExists(userId))) return fail("Client not found.", 404);
  const input = await readChatInput(req);
  if ("error" in input) return input.error;
  const result = await sendMessage(userId, "admin", input);
  if ("error" in result) return result.error;
  return ok({ messages: result.messages }, 201);
}
