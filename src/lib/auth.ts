import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { toSafeUser, type SafeUser } from "./db";
import { getUserById } from "./data/users";
import { touchAdminSeen } from "./data/settings";

const COOKIE = "ew_session";
const MAX_AGE = 60 * 60 * 24 * 7; // 7 days

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 24) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("AUTH_SECRET is missing or too short. Set it in your environment.");
    }
    return new TextEncoder().encode("dev-only-secret-change-me-please-0000");
  }
  return new TextEncoder().encode(s);
}

export async function startSession(userId: string) {
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function endSession() {
  const jar = await cookies();
  jar.set(COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
}

/** The signed-in user, or null. Looks the user up every time so role changes apply at once. */
export async function getSession(): Promise<SafeUser | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    const user = await getUserById(String(payload.sub));
    if (user?.role === "admin") await touchAdminSeen(); // any admin activity counts as "Whunmi is active"
    return user ? toSafeUser(user) : null;
  } catch {
    return null;
  }
}

/** For pages: send signed-out visitors to the login page. */
export async function requireUser(next = "/dashboard"): Promise<SafeUser> {
  const user = await getSession();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

/** For admin pages: clients are sent to their own dashboard. */
export async function requireAdminPage(): Promise<SafeUser> {
  const user = await requireUser("/admin");
  if (user.role !== "admin") redirect("/dashboard");
  return user;
}

export { clearFailures, recordFailure, tooManyAttempts } from "./data/security";
