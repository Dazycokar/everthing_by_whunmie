import type { NextResponse } from "next/server";
import { fail } from "./api";
import { createAutomaticReply, createMessage, readRecentThread, type ChatMessage } from "./data/chat";
import type { Attachment } from "./db";
import { ALLOW, cleanFileName, isImageName, removeUpload, saveUpload, UploadError } from "./files";

export const MAX_CHAT_FILE = 8 * 1024 * 1024;
/** Reads a message sent as plain JSON ({ text }) or as a form with text and a file. */
export async function readChatInput(req: Request): Promise<{ text: string; file: File | null } | { error: NextResponse }> {
  let text = "";
  let file: File | null = null;
  try {
    if ((req.headers.get("content-type") ?? "").includes("multipart/form-data")) {
      const form = await req.formData();
      text = String(form.get("text") ?? "");
      const f = form.get("file");
      if (f instanceof File && f.size > 0) file = f;
    } else {
      const data = await req.json();
      text = typeof data?.text === "string" ? data.text : "";
    }
  } catch {
    return { error: fail("The request could not be read.") };
  }
  text = text.trim();
  if (text.length > 2000) return { error: fail("Messages can be up to 2,000 characters.", 422) };
  if (!text && !file) return { error: fail("Write a message or attach a file.", 422) };
  return { text, file };
}

/** Saves a message (and its file, if any). When a client writes while Whunmie is away, the away message follows it. */
export async function sendMessage(
  userId: string,
  from: "client" | "admin",
  input: { text: string; file: File | null },
): Promise<{ messages: ChatMessage[] } | { error: NextResponse }> {
  let attachment: Attachment | undefined;
  if (input.file) {
    try {
      const name = await saveUpload(input.file, "c", { maxBytes: MAX_CHAT_FILE, allow: ALLOW.chat });
      attachment = {
        name,
        originalName: cleanFileName(input.file.name),
        kind: isImageName(name) ? "image" : "file",
        size: input.file.size,
      };
    } catch (err) {
      if (err instanceof UploadError) return { error: fail(err.message) };
      throw err;
    }
  }
  try {
    return { messages: await createMessage(userId, from, input.text, attachment) };
  } catch (err) {
    await removeUpload(attachment?.name);
    throw err;
  }
}

export async function generateAiReply(userId: string): Promise<ChatMessage | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  try {
    const history = await readRecentThread(userId);
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: "You are the AI customer-support assistant for Everything by Whunmie, an online shop for kitchen and home appliances and home decor. You are not Whunmie, the shop owner. Give concise, friendly help and clearly say you are the AI assistant when relevant. Never invent product availability, delivery dates or fees, order status, bank details, or payment confirmation. If the customer needs account-specific or unverified information, say Whunmie will follow up. Do not claim to have taken an action.",
          },
          ...history.map((item) => ({
            role: item.from === "client" ? "user" : "assistant",
            content: item.text || "(The customer shared an attachment.)",
          })),
        ],
        max_tokens: 300,
        temperature: 0.4,
      }),
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) return null;
    const data = await response.json();
    const text = data.choices?.[0]?.message?.content?.trim();
    if (typeof text !== "string" || !text) return null;
    return await createAutomaticReply(userId, `AI assistant: ${text}`);
  } catch {
    return null;
  }
}

export { previewText, readThread, type ChatMessage } from "./data/chat";
