import { body, fail, needAdmin, ok } from "@/lib/api";
import { adminAct } from "@/lib/data/orders";
import { orderActionSchema } from "@/lib/schemas";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await needAdmin();
  if (auth.error) return auth.error;
  const { id } = await ctx.params;
  const parsed = await body(req, orderActionSchema);
  if (parsed.error) return parsed.error;

  const result = await adminAct(id, parsed.data);
  if ("error" in result) return fail(result.error, result.code);
  return ok({ ok: true });
}
