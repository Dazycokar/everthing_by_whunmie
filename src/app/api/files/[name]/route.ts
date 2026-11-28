import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { attachmentOwner } from "@/lib/data/chat";
import { receiptOwner } from "@/lib/data/orders";
import { FILE_NAME, isImageName, mimeFromName, readUpload } from "@/lib/files";

/**
 * Product images (p-...) are public.
 * Payment receipts (r-...) can only be opened by the client who owns the order, or the admin.
 * Chat files (c-...) can only be opened by the client in that conversation, or the admin.
 */
export async function GET(_req: Request, ctx: { params: Promise<{ name: string }> }) {
  const { name } = await ctx.params;
  if (!FILE_NAME.test(name)) return new NextResponse("Not found", { status: 404 });

  const isPrivate = !name.startsWith("p-");
  let downloadName = name;
  if (isPrivate) {
    const user = await getSession();
    if (!user) return new NextResponse("Sign in to view this file.", { status: 401 });
    if (name.startsWith("r-")) {
      const order = await receiptOwner(name);
      if (!order || (user.role !== "admin" && order.userId !== user.id)) return new NextResponse("Not found", { status: 404 });
      downloadName = `receipt-${order.number}.${name.split(".").pop()}`;
    } else {
      const file = await attachmentOwner(name);
      if (!file || (user.role !== "admin" && file.userId !== user.id)) return new NextResponse("Not found", { status: 404 });
      downloadName = file.originalName;
    }
  }

  const data = await readUpload(name);
  if (!data) return new NextResponse("Not found", { status: 404 });

  const headers: Record<string, string> = {
    "Content-Type": mimeFromName(name),
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'",
    "Cache-Control": isPrivate ? "private, max-age=300" : "public, max-age=31536000, immutable",
  };
  // Pictures open in the browser. Documents always download, so nothing in them can run on our site.
  if (!isImageName(name)) {
    const fallback = downloadName.replace(/[^A-Za-z0-9._ -]/g, "_");
    headers["Content-Disposition"] = `attachment; filename="${fallback}"; filename*=UTF-8''${encodeURIComponent(downloadName)}`;
  }

  return new NextResponse(new Uint8Array(data), { headers });
}
