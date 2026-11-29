import { fail, needAdmin, ok } from "@/lib/api";
import { ALLOW } from "@/lib/files";
import { createSignedUploadUrl } from "@/lib/storage";

export async function POST(req: Request) {
  const auth = await needAdmin();
  if (auth.error) return auth.error;

  const body = await req.json().catch(() => null);
  if (!body || typeof body.fileName !== "string") return fail("Choose an image to upload.");
  const ext = body.fileName.toLowerCase().split(".").pop();
  if (!ext || !ALLOW.productImage.exts.includes(ext as "jpg" | "png" | "webp")) {
    return fail(ALLOW.productImage.hint);
  }

  const name = `p-${crypto.randomUUID().replace(/-/g, "").slice(0, 24)}.${ext}`;
  const signedUrl = await createSignedUploadUrl(name);
  return ok({ name, signedUrl });
}