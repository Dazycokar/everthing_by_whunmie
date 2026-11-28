import { z } from "zod";
import { body, needAdmin, ok } from "@/lib/api";
import { setManualAway } from "@/lib/data/settings";

/** The "I'm away" switch on the messages page. */
export async function POST(req: Request) {
  const auth = await needAdmin();
  if (auth.error) return auth.error;
  const parsed = await body(req, z.object({ away: z.boolean() }));
  if (parsed.error) return parsed.error;
  await setManualAway(parsed.data.away);
  return ok({ away: parsed.data.away });
}
