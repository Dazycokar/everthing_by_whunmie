"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

type Counts = Record<string, number>;
const Ctx = createContext<Counts>({});

/** Polls the notification counts once for everything inside it. */
export function NotificationsProvider({ children }: { children: ReactNode }) {
  const [counts, setCounts] = useState<Counts>({});

  useEffect(() => {
    let stopped = false;
    async function tick() {
      if (document.hidden) return;
      try {
        const res = await fetch("/api/notifications", { cache: "no-store" });
        if (res.ok && !stopped) setCounts(await res.json());
      } catch {
        /* offline: try again on the next tick */
      }
    }
    tick();
    const id = setInterval(tick, 6000);
    const onVisible = () => !document.hidden && tick();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return <Ctx.Provider value={counts}>{children}</Ctx.Provider>;
}

export const useCounts = () => useContext(Ctx);

export function CountBadge({ k }: { k: string }) {
  const n = useCounts()[k] ?? 0;
  if (!n) return null;
  return (
    <span className="ml-auto inline-flex min-w-[1.4rem] items-center justify-center rounded-full bg-marigold px-1.5 text-xs font-bold text-deep">
      {n > 99 ? "99+" : n}
    </span>
  );
}
