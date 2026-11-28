import { fail, needAdmin, ok } from "@/lib/api";
import { ALLOW, saveUpload, UploadError } from "@/lib/files";

export async function POST(req: Request) {
  const auth = await needAdmin();
  if (auth.error) return auth.error;

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return fail("Choose an image to upload.");

  try {
    const name = await saveUpload(file, "p", { maxBytes: 4 * 1024 * 1024, allow: ALLOW.productImage });
    return ok({ name });
  } catch (err) {
    if (err instanceof UploadError) return fail(err.message);
    throw err;
  }
}
