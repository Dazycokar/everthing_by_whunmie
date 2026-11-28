import { sql } from "../db";

const WINDOW_MINUTES = 15;
const MAX_FAILURES = 8;

export async function tooManyAttempts(key: string): Promise<boolean> {
  const [row] = await sql<{ count: number; firstAt: Date | string }[]>`
    select count, first_at from login_attempts where key = ${key} limit 1
  `;
  if (!row) return false;
  const started = new Date(row.firstAt).getTime();
  if (!Number.isFinite(started) || Date.now() - started >= WINDOW_MINUTES * 60_000) {
    await clearFailures(key);
    return false;
  }
  return Number(row.count) >= MAX_FAILURES;
}

export async function recordFailure(key: string): Promise<void> {
  await sql`
    insert into login_attempts (key, count, first_at)
    values (${key}, 1, now())
    on conflict (key) do update
    set count = case
          when login_attempts.first_at < now() - (${WINDOW_MINUTES} * interval '1 minute') then 1
          else login_attempts.count + 1
        end,
        first_at = case
          when login_attempts.first_at < now() - (${WINDOW_MINUTES} * interval '1 minute') then now()
          else login_attempts.first_at
        end
  `;
}

export async function clearFailures(key: string): Promise<void> {
  await sql`delete from login_attempts where key = ${key}`;
}
