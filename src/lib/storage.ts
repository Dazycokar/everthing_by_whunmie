import fs from "node:fs/promises";
import path from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Where uploaded files live.
 * - With SUPABASE_URL and a secret key set: a private Supabase Storage bucket.
 * - Otherwise: a folder on this machine (fine for local work; most hosts wipe it on every deploy).
 * Files are never public. They are always served through /api/files/<name>, which checks who is asking.
 */
const BUCKET = process.env.SUPABASE_STORAGE_BUCKET || "uploads";
const key = () => process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
export const usingSupabaseStorage = () => !!(process.env.SUPABASE_URL && key());

const g = globalThis as unknown as { __whunmiStorage?: SupabaseClient; __whunmiBucketOk?: boolean };

function supabase() {
  return (g.__whunmiStorage ??= createClient(process.env.SUPABASE_URL!, key(), { auth: { persistSession: false, autoRefreshToken: false } }));
}

/** Creates the private bucket if it is missing. `npm run db:migrate` calls this too. */
export async function ensureBucket() {
  if (!usingSupabaseStorage()) return "local" as const;
  const { error } = await supabase().storage.createBucket(BUCKET, { public: false });
  if (error && !/already exists|duplicate/i.test(error.message)) throw new Error(`Could not create the "${BUCKET}" storage bucket: ${error.message}`);
  g.__whunmiBucketOk = true;
  return "supabase" as const;
}

const localDir = () => path.join(process.env.DATA_DIR || path.join(process.cwd(), "data"), "uploads");

export async function putFile(name: string, data: Buffer, contentType: string) {
  if (!usingSupabaseStorage()) {
    await fs.mkdir(localDir(), { recursive: true });
    await fs.writeFile(path.join(localDir(), name), data);
    return;
  }
  const upload = () => supabase().storage.from(BUCKET).upload(name, data, { contentType, upsert: false });
  let { error } = await upload();
  if (error && /bucket not found/i.test(error.message)) {
    await ensureBucket();
    ({ error } = await upload());
  }
  if (error) throw new Error(`Could not store the file: ${error.message}`);
}

export async function createSignedUploadUrl(name: string): Promise<string | null> {
  if (!usingSupabaseStorage()) return null;
  const create = () => supabase().storage.from(BUCKET).createSignedUploadUrl(name);
  let { data, error } = await create();
  if (error && /bucket not found/i.test(error.message)) {
    await ensureBucket();
    ({ data, error } = await create());
  }
  if (error || !data) throw new Error(`Could not prepare the upload: ${error?.message ?? "Unknown storage error."}`);
  return data.signedUrl;
}

export async function getFile(name: string): Promise<Buffer | null> {
  if (!usingSupabaseStorage()) {
    try {
      return await fs.readFile(path.join(localDir(), name));
    } catch {
      return null;
    }
  }
  const { data, error } = await supabase().storage.from(BUCKET).download(name);
  if (error || !data) return null;
  return Buffer.from(await data.arrayBuffer());
}

export async function deleteFile(name: string) {
  if (!usingSupabaseStorage()) {
    await fs.unlink(path.join(localDir(), name)).catch(() => undefined);
    return;
  }
  await supabase().storage.from(BUCKET).remove([name]).catch(() => undefined);
}
