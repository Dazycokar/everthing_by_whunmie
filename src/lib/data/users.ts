import { isUuid, iso, sql, type Role, type SafeUser, type User } from "../db";

interface UserRow extends Omit<User, "createdAt"> {
  createdAt: Date | string;
}

function user(row: UserRow): User {
  return { ...row, createdAt: iso(row.createdAt) };
}

export async function getUserById(id: string): Promise<User | null> {
  if (!isUuid(id)) return null;
  const [row] = await sql<UserRow[]>`select * from users where id = ${id} limit 1`;
  return row ? user(row) : null;
}

export async function getUserByEmail(email: string): Promise<User | null> {
  const [row] = await sql<UserRow[]>`select * from users where lower(email) = ${email.trim().toLowerCase()} limit 1`;
  return row ? user(row) : null;
}

export async function getClient(id: string): Promise<Pick<SafeUser, "id" | "name" | "email"> | null> {
  if (!isUuid(id)) return null;
  const [row] = await sql<{ id: string; name: string; email: string }[]>`
    select id, name, email from users where id = ${id} and role = 'client' limit 1
  `;
  return row ?? null;
}

export async function createUser(input: {
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  role: Role;
}): Promise<User | null> {
  const [row] = await sql<UserRow[]>`
    insert into users (name, email, phone, password_hash, role)
    values (${input.name}, ${input.email.trim().toLowerCase()}, ${input.phone}, ${input.passwordHash}, ${input.role})
    on conflict do nothing
    returning *
  `;
  return row ? user(row) : null;
}

export async function updateProfile(
  id: string,
  profile: { name: string; phone: string; address: string; passwordHash?: string },
): Promise<void> {
  if (!isUuid(id)) throw new Error("Cannot update a profile with an invalid user id.");
  const rows = profile.passwordHash
    ? await sql<{ id: string }[]>`
        update users set name = ${profile.name}, phone = ${profile.phone}, address = ${profile.address},
                         password_hash = ${profile.passwordHash}
        where id = ${id} returning id
      `
    : await sql<{ id: string }[]>`
        update users set name = ${profile.name}, phone = ${profile.phone}, address = ${profile.address}
        where id = ${id} returning id
      `;
  if (!rows.length) throw new Error("The user profile no longer exists.");
}
