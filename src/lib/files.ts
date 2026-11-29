import { deleteFile, getFile, putFile } from "./storage";

export type Ext = "jpg" | "png" | "webp" | "gif" | "pdf" | "docx" | "xlsx";

/** Work out the real file type from the first bytes. Never trust the browser's file type. */
export function sniff(buf: Buffer, originalName = ""): Ext | null {
  if (buf.length > 4 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buf.length > 12 && buf.subarray(0, 4).toString("latin1") === "RIFF" && buf.subarray(8, 12).toString("latin1") === "WEBP") return "webp";
  if (buf.length > 6 && ["GIF87a", "GIF89a"].includes(buf.subarray(0, 6).toString("latin1"))) return "gif";
  if (buf.length > 5 && buf.subarray(0, 5).toString("latin1") === "%PDF-") return "pdf";
  // Word and Excel files are zip archives, so the bytes alone cannot tell them apart.
  // A zip is accepted only when its name says .docx or .xlsx, and it is always served as a download.
  if (buf.length > 4 && buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04) {
    const ext = originalName.toLowerCase().split(".").pop();
    if (ext === "docx" || ext === "xlsx") return ext;
  }
  return null;
}

const MIME_BY_EXT: Record<Ext, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};
const extOf = (name: string) => name.split(".").pop() ?? "";
export const mimeFromName = (name: string) => MIME_BY_EXT[extOf(name) as Ext] ?? "application/octet-stream";
export const isImageName = (name: string) => ["jpg", "png", "webp", "gif"].includes(extOf(name));

/** p = public product image, r = private payment receipt, c = private chat attachment. */
export const FILE_NAME = /^[prc]-[a-f0-9]{24}\.(jpg|png|webp|gif|pdf|docx|xlsx)$/;

export class UploadError extends Error {}

export const ALLOW = {
  productImage: { exts: ["jpg", "png", "webp"], hint: "Upload a JPG, PNG or WebP image." },
  receipt: { exts: ["jpg", "png", "webp", "pdf"], hint: "Upload a JPG, PNG, WebP or PDF file." },
  chat: {
    exts: ["jpg", "png", "webp", "gif", "pdf", "docx", "xlsx"],
    hint: "You can send images (JPG, PNG, WebP, GIF), PDF, Word (.docx) and Excel (.xlsx) files.",
  },
} as const;

/** A safe name to show people. The stored file never uses it. */
export function cleanFileName(raw: string) {
  const base = raw.split(/[\\/]/).pop() ?? "";
  // eslint-disable-next-line no-control-regex
  const cleaned = base.replace(/[\u0000-\u001f\u007f<>:"|?*]/g, "").trim().slice(-100);
  return cleaned || "file";
}

/** Validates and stores an uploaded file. Returns the stored file name. */
export async function saveUpload(
  file: File,
  prefix: "p" | "r" | "c",
  opts: { maxBytes?: number; allow: { exts: readonly string[]; hint: string } },
) {
  if (file.size === 0) throw new UploadError("That file is empty.");
  if (opts.maxBytes !== undefined && file.size > opts.maxBytes) {
    throw new UploadError(`That file is too large. The limit is ${Math.round(opts.maxBytes / 1024 / 1024)} MB.`);
  }
  const buf = Buffer.from(await file.arrayBuffer());
  const ext = sniff(buf, file.name);
  if (!ext || !opts.allow.exts.includes(ext)) throw new UploadError(opts.allow.hint);
  const name = `${prefix}-${crypto.randomUUID().replace(/-/g, "").slice(0, 24)}.${ext}`;
  await putFile(name, buf, MIME_BY_EXT[ext]);
  return name;
}

export async function readUpload(name: string) {
  if (!FILE_NAME.test(name)) return null;
  return getFile(name);
}

export async function removeUpload(name?: string) {
  if (!name || !FILE_NAME.test(name)) return;
  await deleteFile(name);
}
