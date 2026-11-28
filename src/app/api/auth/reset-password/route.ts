import { createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import { body, fail, ok } from "@/lib/api";
import { consumePasswordResetToken } from "@/lib/data/users";
import { resetPasswordSchema } from "@/lib/schemas";

export async function POST(req: Request) {
  const parsed = await body(req, resetPasswordSchema);
  if (parsed.error) return parsed.error;
  const { token, password } = parsed.data;
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const passwordHash = await bcrypt.hash(password, 10);
  const updated = await consumePasswordResetToken(tokenHash, passwordHash);
  if (!updated) return fail("This reset link is invalid or expired. Request a new one.", 400);
  return ok({ ok: true });
}