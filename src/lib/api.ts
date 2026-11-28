import { NextResponse } from "next/server";
import type { ZodTypeAny, z } from "zod";
import { getSession } from "./auth";
import type { SafeUser } from "./db";

export const ok = <T>(data: T, status = 200) => NextResponse.json(data, { status });
export const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Reads and validates a JSON body. Returns either the data or a ready-made error response. */
export async function body<S extends ZodTypeAny>(
  req: Request,
  schema: S,
): Promise<{ data: z.infer<S>; error?: undefined } | { data?: undefined; error: NextResponse }> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return { error: fail("The request could not be read.") };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return { error: fail(first?.message || "Check the details and try again.", 422) };
  }
  return { data: parsed.data };
}

export async function needUser(): Promise<{ user: SafeUser; error?: undefined } | { user?: undefined; error: NextResponse }> {
  const user = await getSession();
  if (!user) return { error: fail("Sign in to continue.", 401) };
  return { user };
}

export async function needAdmin(): Promise<{ user: SafeUser; error?: undefined } | { user?: undefined; error: NextResponse }> {
  const user = await getSession();
  if (!user) return { error: fail("Sign in to continue.", 401) };
  if (user.role !== "admin") return { error: fail("Only the admin can do that.", 403) };
  return { user };
}

export function clientIp(req: Request) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}
