"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ChatBox } from "./ChatBox";

interface Thread {
  userId: string;
  name: string;
  email: string;
  last: string;
  lastAt: string;
  unread: number;
  from: "client" | "admin";
}

interface Presence {
  available: boolean;
  reason: "online" | "manual" | "hours" | "idle";
  manualAway: boolean;
  autoReply: boolean;
}

function StatusBar({ presence, onToggle, busy }: { presence: Presence; onToggle: (away: boolean) => void; busy: boolean }) {
  let text: string;
  if (presence.available) text = "Clients see you as online. You will get new messages here.";
  else if (presence.reason === "manual") text = presence.autoReply ? "You are set as away. Clients get your automatic reply." : "You are set as away. Clients see you as away.";
  else if (presence.reason === "hours") text = "It is outside your opening hours, so clients see you as away.";
  else text = "Clients see you as away.";

  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border border-line bg-[#F8F6F1] px-4 py-3" role="status">
      <p className="flex items-center gap-2.5 text-sm font-medium text-ink">
        <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${presence.available ? "bg-ok" : "bg-marigold"}`} aria-hidden="true" />
        {text}
      </p>
      <div className="flex items-center gap-2">
        <Link href="/admin/settings" className="text-sm font-semibold text-glaze hover:underline">Away message and hours</Link>
        {presence.manualAway ? (
          <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => onToggle(false)}>I am back</button>
        ) : (
          <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => onToggle(true)}>Set me as away</button>
        )}
      </div>
    </div>
  );
}

export function AdminChat({ initial }: { initial?: { id: string; name: string; email: string } }) {
  const [threads, setThreads] = useState<Thread[]>([]);
  const [presence, setPresence] = useState<Presence | null>(null);
  const [toggling, setToggling] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [selected, setSelected] = useState<string | null>(initial?.id ?? null);

  const pull = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/chat", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setThreads(data.threads);
      setPresence(data.presence);
      setLoaded(true);
    } catch {
      /* try again on the next tick */
    }
  }, []);

  useEffect(() => {
    void pull();
    const id = setInterval(() => {
      if (!document.hidden) void pull();
    }, 4000);
    return () => clearInterval(id);
  }, [pull]);

  async function setAway(away: boolean) {
    setToggling(true);
    await fetch("/api/admin/presence", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ away }),
    });
    await pull();
    setToggling(false);
  }

  // A client opened from an order may not have written yet, so they are not in the inbox.
  const list: Thread[] =
    initial && !threads.some((t) => t.userId === initial.id)
      ? [{ userId: initial.id, name: initial.name, email: initial.email, last: "No messages yet", lastAt: "", unread: 0, from: "admin" }, ...threads]
      : threads;
  const current = list.find((t) => t.userId === selected);

  return (
    <div>
      {presence && <StatusBar presence={presence} onToggle={setAway} busy={toggling} />}
      <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
        <div className={`panel max-h-[72vh] overflow-y-auto border-line bg-white shadow-[0_18px_55px_rgba(36,45,39,0.05)] ${current ? "hidden lg:block" : ""}`}>
          <div className="border-b border-line bg-[#F8F6F1] px-4 py-4">
            <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-marigold">Studio inbox</p>
            <p className="font-display text-2xl font-semibold text-deep">Correspondence</p>
          </div>
          {loaded && list.length === 0 ? (
            <p className="p-6 text-center text-sm text-mute">No notes yet. New client messages will arrive here.</p>
          ) : (
            <ul className="divide-y divide-line" aria-label="Conversations">
              {list.map((t) => (
                <li key={t.userId}>
                  <button
                    type="button"
                    onClick={() => setSelected(t.userId)}
                    aria-current={t.userId === selected ? "true" : undefined}
                    className={`flex w-full items-start gap-3 border-l-2 px-4 py-4 text-left transition-colors ${
                      t.userId === selected ? "border-glaze bg-glaze-soft/60" : "border-transparent hover:bg-porcelain"
                    }`}
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center border border-marigold/50 bg-deep font-display text-lg font-semibold text-marigold" aria-hidden="true">
                      {t.name.charAt(0).toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate font-semibold text-ink">{t.name}</span>
                        {t.unread > 0 && (
                          <span className="inline-flex min-w-[1.4rem] items-center justify-center rounded-full bg-marigold px-1.5 text-xs font-bold text-deep">{t.unread}</span>
                        )}
                      </span>
                      <span className="block truncate text-sm text-mute">{t.from === "admin" && t.lastAt ? "You: " : ""}{t.last}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className={current ? "" : "hidden lg:block"}>
          {current ? (
            <>
              <div className="mb-3 lg:hidden">
                <button type="button" className="btn btn-ghost btn-sm lg:hidden" onClick={() => setSelected(null)}>Back</button>
              </div>
              <ChatBox key={current.userId} endpoint={`/api/admin/chat/${current.userId}`} me="admin" otherName={current.name} emptyText="No messages yet. Send a thoughtful first reply below." />
            </>
          ) : (
            <div className="panel grid h-full min-h-[360px] place-items-center border-line bg-[#F8F6F1] p-10 text-center text-mute">
              <div>
                <span className="mx-auto mb-4 grid h-12 w-12 place-items-center border border-marigold/60 bg-white font-display text-2xl text-marigold" aria-hidden="true">W</span>
                <p className="font-display text-2xl font-semibold text-deep">A quiet place for good service.</p>
                <p className="mt-1 text-sm">Choose a client note to begin.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
