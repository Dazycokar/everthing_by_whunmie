import { createHash, randomBytes } from "node:crypto";
import { body, clientIp, fail, ok } from "@/lib/api";
import { recordFailure, tooManyAttempts } from "@/lib/auth";
import { createPasswordResetToken, deletePasswordResetToken, getUserByEmail } from "@/lib/data/users";
import { forgotPasswordSchema } from "@/lib/schemas";
import { sendPasswordResetEmail } from "@/lib/password-reset-email";

const GENERIC_MESSAGE = "If an account exists for that email, a password reset link will be sent.";

export async function POST(req: Request) {
  const parsed = await body(req, forgotPasswordSchema);
  if (parsed.error) return parsed.error;
  if (!process.env.APP_URL || !process.env.RESEND_API_KEY || !process.env.RESEND_FROM_EMAIL) {
    return fail("Password reset email is not configured. Please contact the store for help.", 503);
  }

  const { email } = parsed.data;
  const key = `${clientIp(req)}:password-reset:${email}`;
  if (await tooManyAttempts(key)) return fail("Too many requests. Wait a few minutes and try again.", 429);
  await recordFailure(key);

  const user = await getUserByEmail(email);
  if (!user) return ok({ message: GENERIC_MESSAGE });

  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  await createPasswordResetToken(user.id, tokenHash);

  let resetUrl: string;
  try {
    const base = new URL(process.env.APP_URL);
    if (base.protocol !== "https:" && base.hostname !== "localhost") throw new Error("APP_URL must use HTTPS.");
    const link = new URL("/reset-password", base);
    link.searchParams.set("token", token);
    resetUrl = link.toString();
  } catch {
    await deletePasswordResetToken(tokenHash);
    return fail("Password reset is not configured correctly. Please contact the store for help.", 503);
  }

  if (!(await sendPasswordResetEmail(email, resetUrl))) await deletePasswordResetToken(tokenHash);
  return ok({ message: GENERIC_MESSAGE });
}