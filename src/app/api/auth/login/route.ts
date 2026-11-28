import bcrypt from "bcryptjs";
import { body, clientIp, fail, ok } from "@/lib/api";
import { clearFailures, recordFailure, startSession, tooManyAttempts } from "@/lib/auth";
import { getUserByEmail } from "@/lib/data/users";
import { loginSchema } from "@/lib/schemas";

// Compared against when the email is unknown, so timing does not reveal which emails exist.
const DUMMY_HASH = "$2a$10$CwTycUXWue0Thq9StjUM0uJ8.kYvQ0Z0cXy2eTqUo5rJ5lq6a7a1W";

export async function POST(req: Request) {
  const parsed = await body(req, loginSchema);
  if (parsed.error) return parsed.error;
  const { email, password } = parsed.data;

  const key = `${clientIp(req)}:${email}`;
  if (await tooManyAttempts(key)) return fail("Too many attempts. Wait a few minutes and try again.", 429);

  const user = await getUserByEmail(email);
  const valid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !valid) {
    await recordFailure(key);
    return fail("That email and password do not match.", 401);
  }

  await clearFailures(key);
  await startSession(user.id);
  return ok({ role: user.role });
}
