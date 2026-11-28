"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ClipboardEvent, type DragEvent, type FormEvent, type KeyboardEvent } from "react";

interface Attachment {
  name: string;
  originalName: string;
  kind: "image" | "file";
  size: number;
}

interface Msg {
  id: string;
  from: "client" | "admin";
  text: string;
  attachment?: Attachment;
  auto?: boolean;
  createdAt: string;
}

interface Presence {
  available: boolean;
  note: string;
}

const MAX_BYTES = 8 * 1024 * 1024;
const ACCEPT = "image/jpeg,image/png,image/webp,image/gif,application/pdf,.docx,.xlsx";

const time = (iso: string) =>
  new Date(iso).toLocaleString("en-NG", { hour: "numeric", minute: "2-digit", day: "numeric", month: "short" });

const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-NG", { weekday: "long", day: "numeric", month: "long" });

function size(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function FileIcon({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5" />
    </svg>
  );
}

function AttachmentView({ a, mine, onLoad }: { a: Attachment; mine: boolean; onLoad: () => void }) {
  const href = `/api/files/${a.name}`;
  if (a.kind === "image") {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-xl" aria-label={`Open picture ${a.originalName}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={href} alt={a.originalName} onLoad={onLoad} className="max-h-64 w-auto max-w-full object-cover" />
      </a>
    );
  }
  return (
    <a
      href={href}
      download={a.originalName}
      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 ${mine ? "bg-white/15 hover:bg-white/25" : "bg-glaze-soft hover:bg-glaze-sky/60"}`}
    >
      <FileIcon />
      <span className="min-w-0">
        <span className="block max-w-[14rem] truncate text-sm font-semibold">{a.originalName}</span>
        <span className={`block text-xs ${mine ? "text-glaze-sky" : "text-mute"}`}>{size(a.size)}. Tap to download</span>
      </span>
    </a>
  );
}

export function ChatBox({
  endpoint,
  me,
  emptyText,
  otherName,
}: {
  endpoint: string;
  me: "client" | "admin";
  emptyText: string;
  otherName?: string;
}) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [presence, setPresence] = useState<Presence | null>(null);
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const stickRef = useRef(true);
  const lastRef = useRef<string | null>(null);

  const preview = useMemo(() => (file && file.type.startsWith("image/") ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const merge = useCallback((incoming: Msg[]) => {
    if (incoming.length === 0) return;
    setMessages((prev) => {
      const seen = new Set(prev.map((m) => m.id));
      const fresh = incoming.filter((m) => !seen.has(m.id));
      if (fresh.length === 0) return prev;
      return [...prev, ...fresh].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    });
  }, []);

  useEffect(() => {
    lastRef.current = messages.length ? messages[messages.length - 1].createdAt : null;
  }, [messages]);

  // Load the conversation, then check for new messages every 3 seconds.
  useEffect(() => {
    let stopped = false;
    async function pull() {
      if (document.hidden && loaded) return;
      try {
        const url = lastRef.current ? `${endpoint}?after=${encodeURIComponent(lastRef.current)}` : endpoint;
        const res = await fetch(url, { cache: "no-store" });
        if (!res.ok || stopped) return;
        const data = await res.json();
        merge(data.messages);
        if (data.presence) setPresence(data.presence);
        setLoaded(true);
      } catch {
        /* offline: try again on the next tick */
      }
    }
    pull();
    const id = setInterval(pull, 3000);
    return () => {
      stopped = true;
      clearInterval(id);
    };
  }, [endpoint, merge, loaded]);

  const scrollDown = useCallback(() => {
    const el = listRef.current;
    if (el && stickRef.current) el.scrollTop = el.scrollHeight;
  }, []);

  // Keep the newest message in view, unless the reader has scrolled up.
  useEffect(scrollDown, [messages, scrollDown]);

  function pick(f: File | null | undefined) {
    if (!f) return;
    if (f.size > MAX_BYTES) {
      setError("That file is too large. The limit is 8 MB.");
      return;
    }
    setError("");
    setFile(f);
  }

  async function send(e?: FormEvent) {
    e?.preventDefault();
    const value = text.trim();
    if ((!value && !file) || sending) return;
    setSending(true);
    setError("");
    try {
      let res: Response;
      if (file) {
        const form = new FormData();
        form.set("text", value);
        form.set("file", file);
        res = await fetch(endpoint, { method: "POST", body: form });
      } else {
        res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: value }),
        });
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Your message was not sent. Try again.");
      } else {
        stickRef.current = true;
        merge(data.messages);
        setText("");
        setFile(null);
      }
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    }
    setSending(false);
  }

  function onKey(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void send();
    }
  }

  function onPaste(e: ClipboardEvent<HTMLTextAreaElement>) {
    const f = e.clipboardData.files?.[0];
    if (f) {
      e.preventDefault();
      pick(f);
    }
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    pick(e.dataTransfer.files?.[0]);
  }

  return (
    <div className="panel flex h-[min(72vh,700px)] min-h-[460px] flex-col overflow-hidden border-line bg-white shadow-[0_18px_55px_rgba(36,45,39,0.07)]" onDragOver={(e) => e.preventDefault()} onDrop={onDrop}>
      <div className="flex items-center gap-4 border-b border-line bg-white px-5 py-4 sm:px-7">
        <span className="grid h-11 w-11 shrink-0 place-items-center border border-marigold/60 bg-deep font-display text-xl font-semibold text-marigold" aria-hidden="true">W</span>
        <div className="min-w-0">
          <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-marigold">
            {me === "client" ? "Everything by Whunmie" : "Private correspondence"}
          </p>
          <p className="truncate font-display text-2xl font-semibold leading-tight text-deep">
            {me === "client" ? "A note to Whunmie" : otherName ?? "Client conversation"}
          </p>
        </div>
        <span className="ml-auto hidden border-l border-line pl-4 text-right text-xs leading-relaxed text-mute sm:block">
          A personal reply,<br />from the studio
        </span>
      </div>

      {me === "client" && presence && (
        <div className="border-b border-line bg-[#F8F6F1] px-5 py-2.5 sm:px-7" role="status">
          <p className="flex items-center gap-2 text-sm font-medium text-ink">
            <span className={`h-2 w-2 rounded-full ${presence.available ? "bg-ok" : "bg-marigold"}`} aria-hidden="true" />
            {presence.available ? "Whunmie is available" : "Whunmie is away at the moment"}
          </p>
          {!presence.available && (
            <p className="mt-1 pl-4 text-sm text-mute">Your note will be waiting for her. {presence.note}</p>
          )}
        </div>
      )}

      <div
        ref={listRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          stickRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}
        className="chat-scroll flex-1 space-y-5 overflow-y-auto bg-[#F8F6F1] px-4 py-6 sm:px-7"
        role="log"
        aria-live="polite"
        aria-label="Conversation"
      >
        {loaded && messages.length === 0 && (
          <div className="grid h-full min-h-48 place-content-center justify-items-center px-6 text-center">
            <span className="mb-4 grid h-12 w-12 place-items-center border border-marigold/60 bg-white font-display text-2xl text-marigold" aria-hidden="true">W</span>
            <p className="font-display text-2xl font-semibold text-deep">The conversation starts here.</p>
            <p className="mt-1 max-w-sm text-sm text-mute">{emptyText}</p>
          </div>
        )}
        {messages.map((m, index) => {
          const mine = m.from === me;
          const firstOfDay = index === 0 || new Date(messages[index - 1].createdAt).toDateString() !== new Date(m.createdAt).toDateString();
          const sender = mine ? "You" : me === "client" ? "Whunmie" : otherName ?? "Client";
          const bubble = m.auto
            ? "border border-marigold/40 bg-[#F1EBDD] text-ink"
            : mine
              ? "rounded-tl-sm bg-deep text-white"
              : "rounded-tr-sm border border-line bg-white text-ink";
          return (
            <div key={m.id}>
              {firstOfDay && (
                <div className="mb-5 flex items-center gap-3" aria-hidden="true">
                  <span className="h-px flex-1 bg-line" />
                  <span className="font-sans text-[10px] font-semibold uppercase tracking-[0.16em] text-mute">{day(m.createdAt)}</span>
                  <span className="h-px flex-1 bg-line" />
                </div>
              )}
              <div className={`flex items-end gap-2.5 ${mine ? "justify-end" : "justify-start"}`}>
                {!mine && (
                  <span className="mb-5 grid h-8 w-8 shrink-0 place-items-center border border-marigold/50 bg-white font-display text-sm font-semibold text-glaze" aria-hidden="true">
                    {m.auto ? "E" : sender.charAt(0).toUpperCase()}
                  </span>
                )}
                <div className={`flex max-w-[86%] flex-col ${mine ? "items-end" : "items-start"}`}>
                  <div className={`mb-1.5 flex items-center gap-2 px-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] ${m.auto ? "text-[#8A7047]" : "text-mute"}`}>
                    <span>{m.auto ? (me === "admin" ? "Studio · automatic note" : "Automated studio reply") : sender}</span>
                    <span aria-hidden="true">·</span>
                    <time dateTime={m.createdAt} className="font-medium tracking-normal">{time(m.createdAt)}</time>
                  </div>
                  <div className={`max-w-full space-y-2 px-4 py-3 ${bubble}`}>
                    {m.attachment && <AttachmentView a={m.attachment} mine={mine && !m.auto} onLoad={scrollDown} />}
                    {m.text && <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed">{m.text}</p>}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <form onSubmit={send} className="border-t border-line bg-white px-4 py-4 sm:px-6">
        {file && (
          <div className="mb-3 flex items-center gap-3 border border-line bg-[#F8F6F1] p-2">
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="" className="h-12 w-12 rounded-md object-cover" />
            ) : (
              <span className="grid h-12 w-12 place-items-center rounded-md bg-glaze-soft text-glaze"><FileIcon /></span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink">{file.name}</p>
              <p className="text-xs text-mute">{size(file.size)}</p>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setFile(null); setError(""); }} disabled={sending}>Remove</button>
          </div>
        )}
        {error && <p role="alert" className="mb-2 px-1 text-sm font-semibold text-bad">{error}</p>}
        <div className="flex items-end gap-2">
          <input
            ref={fileRef}
            type="file"
            accept={ACCEPT}
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => {
              pick(e.target.files?.[0]);
              e.target.value = ""; // lets the same file be chosen again after removing it
            }}
          />
          <button type="button" className="btn btn-ghost h-11 px-3" onClick={() => fileRef.current?.click()} disabled={sending} aria-label="Attach an image or file" title="Attach an image or file">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 11.5l-8.6 8.6a5 5 0 0 1-7.1-7.1l8.6-8.6a3.3 3.3 0 0 1 4.7 4.7l-8.6 8.6a1.7 1.7 0 0 1-2.4-2.4l7.9-7.9" />
            </svg>
          </button>
          <label htmlFor="chat-text" className="sr-only">Message</label>
          <textarea
            id="chat-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKey}
            onPaste={onPaste}
            rows={1}
            maxLength={2000}
            placeholder={file ? "Add a message (optional)" : "Write a message"}
            className="input max-h-32 min-h-[44px] resize-none rounded-sm border-line bg-[#F8F6F1] focus:border-glaze focus:ring-glaze/15"
          />
          <button type="submit" className="btn btn-marigold h-11 px-4" disabled={sending || (!text.trim() && !file)}>
            {sending ? "Sending…" : "Send note"}
          </button>
        </div>
        <p className="mt-2 px-1 text-[11px] text-mute">Enter to send · Shift + Enter for a new line · Attachments up to 8 MB</p>
      </form>
    </div>
  );
}
