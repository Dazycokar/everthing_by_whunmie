import type { Metadata } from "next";
import { ChatBox } from "@/components/ChatBox";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Messages" };

export default async function ClientChat() {
  await requireUser("/dashboard/chat");
  return (
    <>
      <section className="mb-7 max-w-3xl">
        <p className="mb-2 font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-marigold">Personal assistance</p>
        <h1 className="font-display text-4xl font-semibold leading-none text-deep sm:text-5xl">Let’s talk about it.</h1>
        <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-mute">
          Ask Whunmie about a piece, your order, or anything you’d like to know before it finds its place at home.
        </p>
      </section>
      <div className="max-w-4xl">
        <ChatBox endpoint="/api/chat" me="client" emptyText="No messages yet. Ask about a product, delivery or an order and Whunmie will reply here." />
      </div>
    </>
  );
}
