"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { dateTime, naira } from "@/lib/format";
import type { OrderStatus, PaymentStatus } from "@/lib/db";

interface Props {
  orderId: string;
  number: string;
  total: number;
  initial: { status: OrderStatus; payment: PaymentStatus; note?: string; approvedAt?: string };
  bank: { bankName: string; accountName: string; accountNumber: string };
}

function Copy({ value, label }: { value: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="rounded-md border border-line px-2.5 py-1 text-sm font-semibold text-glaze hover:border-glaze"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setDone(true);
          setTimeout(() => setDone(false), 1800);
        } catch {
          /* clipboard blocked: the value is still on screen to copy by hand */
        }
      }}
      aria-label={`Copy ${label}`}
    >
      {done ? "Copied" : "Copy"}
    </button>
  );
}

function Row({ label, value, copy }: { label: string; value: string; copy?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-line/70 py-3 last:border-0">
      <div className="min-w-0">
        <dt className="text-sm text-mute">{label}</dt>
        <dd className="truncate font-display text-lg font-bold text-deep">{value}</dd>
      </div>
      {copy && <Copy value={value} label={label} />}
    </div>
  );
}

export function PayPanel({ orderId, number, total, initial, bank }: Props) {
  const router = useRouter();
  const [status, setStatus] = useState(initial.status);
  const [payment, setPayment] = useState(initial.payment);
  const [note, setNote] = useState(initial.note);
  const [approvedAt, setApprovedAt] = useState(initial.approvedAt);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // While we wait for Whunmie, check for her decision every 4 seconds.
  useEffect(() => {
    if (payment !== "submitted") return;
    let stopped = false;
    async function check() {
      try {
        const res = await fetch(`/api/orders/${orderId}`, { cache: "no-store" });
        if (!res.ok || stopped) return;
        const data = await res.json();
        if (data.payment.status !== "submitted") {
          setPayment(data.payment.status);
          setNote(data.payment.note);
          setApprovedAt(data.payment.approvedAt);
          setStatus(data.status);
          router.refresh();
        }
      } catch {
        /* try again on the next tick */
      }
    }
    const id = setInterval(check, 4000);
    return () => {
      stopped = true;
      clearInterval(id);
    };
  }, [payment, orderId, router]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch(`/api/orders/${orderId}/pay`, { method: "POST", body: new FormData(e.currentTarget) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Could not send your payment details. Try again.");
        setBusy(false);
        return;
      }
      setPayment("submitted");
      setNote(undefined);
      setBusy(false);
      router.refresh();
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
      setBusy(false);
    }
  }

  if (status === "declined" || status === "cancelled") {
    return (
      <div className="panel p-7">
        <h2 className="text-2xl">This order is {status === "declined" ? "declined" : "cancelled"}</h2>
        <p className="mt-2 text-mute">You do not need to pay for it. If you already sent money, message Whunmie and she will sort it out.</p>
        <Link href="/dashboard/chat" className="btn btn-primary mt-5">Message Whunmie</Link>
      </div>
    );
  }

  if (payment === "approved") {
    return (
      <div className="rounded-xl border border-ok/30 bg-ok-soft p-7" role="status">
        <div className="flex items-center gap-4">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-ok text-white">
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          </span>
          <div>
            <h2 className="text-3xl text-ok">Payment approved</h2>
            <p className="text-ink">
              Whunmie confirmed {naira(total)} for order {number}
              {approvedAt ? ` on ${dateTime(approvedAt)}` : ""}.
            </p>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href={`/dashboard/orders/${orderId}`} className="btn btn-primary">View order</Link>
          <Link href="/shop" className="btn btn-ghost">Keep shopping</Link>
        </div>
      </div>
    );
  }

  if (payment === "submitted") {
    return (
      <div className="panel p-7" role="status">
        <div className="flex items-center gap-3">
          <span className="relative flex h-3 w-3">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-marigold opacity-75" />
            <span className="relative inline-flex h-3 w-3 rounded-full bg-marigold" />
          </span>
          <h2 className="text-2xl">Waiting for Whunmie to confirm</h2>
        </div>
        <p className="mt-3 max-w-prose text-mute">
          We have your payment details for {naira(total)}. This page updates by itself the moment Whunmie approves it, so you can keep it open or come back later from your dashboard.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/dashboard/chat" className="btn btn-ghost">Message Whunmie</Link>
          <Link href={`/dashboard/orders/${orderId}`} className="btn btn-ghost">View order</Link>
        </div>
      </div>
    );
  }

  // unpaid or rejected
  return (
    <div className="space-y-6">
      {payment === "rejected" && (
        <div className="rounded-xl border border-bad/30 bg-bad-soft p-5" role="alert">
          <p className="font-semibold text-bad">Whunmie could not confirm your payment</p>
          {note && <p className="mt-1 text-ink">Reason: {note}</p>}
          <p className="mt-1 text-ink">Check the details below, then send your payment details again or message her.</p>
        </div>
      )}

      <section className="panel p-6 sm:p-7">
        <h2 className="text-xl">1. Send {naira(total)} by bank transfer</h2>
        <dl className="mt-3">
          <Row label="Bank" value={bank.bankName} />
          <Row label="Account name" value={bank.accountName} />
          <Row label="Account number" value={bank.accountNumber} copy />
          <Row label="Amount" value={naira(total)} />
          <Row label="Use this as the transfer note" value={number} copy />
        </dl>
      </section>

      <form onSubmit={submit} className="panel space-y-5 p-6 sm:p-7">
        <h2 className="text-xl">2. Tell us you have paid</h2>
        <div>
          <label htmlFor="senderName" className="label">Name on the account you paid from</label>
          <input id="senderName" name="senderName" required maxLength={80} className="input" autoComplete="name" />
        </div>
        <div>
          <label htmlFor="receipt" className="label">Receipt or screenshot (optional)</label>
          <input id="receipt" name="receipt" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="input file:mr-3 file:rounded-md file:border-0 file:bg-glaze-soft file:px-3 file:py-1.5 file:font-semibold file:text-glaze" />
          <p className="hint">JPG, PNG, WebP or PDF, up to 5 MB. A receipt helps Whunmie confirm faster.</p>
        </div>
        {error && <p role="alert" className="rounded-lg bg-bad-soft px-3.5 py-2.5 text-sm font-semibold text-bad">{error}</p>}
        <button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={busy}>
          {busy ? "Sending…" : "I have paid"}
        </button>
      </form>
    </div>
  );
}
