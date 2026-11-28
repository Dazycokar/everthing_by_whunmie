import bcrypt from "bcryptjs";
import { body, fail, ok } from "@/lib/api";
import { startSession } from "@/lib/auth";
import { createUser } from "@/lib/data/users";
import { signupSchema } from "@/lib/schemas";

export async function POST(req: Request) {
  const parsed = await body(req, signupSchema);
  if (parsed.error) return parsed.error;
  const { name, email, phone, password } = parsed.data;

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await createUser({ name, email, phone, passwordHash, role: "client" });
  if (!user) return fail("An account with that email already exists. Log in instead.", 409);
  await startSession(user.id);
  return ok({ role: user.role });
}
