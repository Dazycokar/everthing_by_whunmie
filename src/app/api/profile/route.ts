import bcrypt from "bcryptjs";
import { body, fail, needUser, ok } from "@/lib/api";
import { getUserById, updateProfile } from "@/lib/data/users";
import { profileSchema } from "@/lib/schemas";

export async function PUT(req: Request) {
  const auth = await needUser();
  if (auth.error) return auth.error;
  const parsed = await body(req, profileSchema);
  if (parsed.error) return parsed.error;
  const { name, phone, address, currentPassword, newPassword } = parsed.data;

  let passwordHash: string | undefined;
  if (newPassword) {
    if (!currentPassword) return fail("Enter your current password to set a new one.", 422);
    const me = await getUserById(auth.user.id);
    if (!me || !(await bcrypt.compare(currentPassword, me.passwordHash))) {
      return fail("Your current password is not right.", 403);
    }
    passwordHash = await bcrypt.hash(newPassword, 10);
  }

  await updateProfile(auth.user.id, { name, phone, address, passwordHash });
  return ok({ ok: true });
}
