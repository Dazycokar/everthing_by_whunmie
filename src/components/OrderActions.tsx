"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { OrderStatus, PaymentStatus } from "@/lib/db";

type Body =
  | { action: "accept" }
  | { action: "decline" }
  | { action: "confirm_payment" }
  | { action: "reject_payment"; note: string }
  | { action: "set_status"; status: "out_for_delivery" | "delivered" };

export function OrderActions({ orderId, status, payment }: { orderId: string; status: OrderStatus; payment: PaymentStatus }) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");
  const [declining, setDeclining] = useState(false);

  const closed = status === "declined" || status === "cancelled";

  async function run(key: string, body: Body) {
    setBusy(key);
    setError("");
    const res = await fetch(`/api/admin/orders/${orderId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    setBusy("");
    if (!res.ok) {
      setError(data.error ?? "That did not work. Try again.");
      return;
    }
    setRejecting(false);
    setDeclining(false);
    setNote("");
    router.refresh();
  }

  if (closed) {
    return <p className="text-[15px] text-mute">This order is closed, so there is nothing left to do.</p>;
  }

  return (
    <div className="space-y-6">
      {status === "pending" && (
        <div>
          <h3 className="mb-2 font-sans text-[15px] font-semibold tracking-normal text-ink">Order</h3>
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-primary" disabled={!!busy} onClick={() => run("accept", { action: "accept" })}>
              {busy === "accept" ? "Accepting…" : "Accept order"}
            </button>
            {!declining ? (
              payment !== "approved" && (
                <button className="btn btn-danger" onClick={() => setDeclining(true)}>Decline</button>
              )
            ) : (
              <>
                <button className="btn btn-danger" disabled={!!busy} onClick={() => run("decline", { action: "decline" })}>
                  {busy === "decline" ? "Declining…" : "Yes, decline this order"}
                </button>
                <button className="btn btn-ghost" onClick={() => setDeclining(false)}>Keep it</button>
              </>
            )}
          </div>
        </div>
      )}

      {payment !== "approved" && (
        <div>
          <h3 className="mb-2 font-sans text-[15px] font-semibold tracking-normal text-ink">Payment</h3>
          {payment === "unpaid" && <p className="mb-3 text-[15px] text-mute">The client has not said they paid yet. If you already see the money in your account, you can approve it now.</p>}
          {payment === "rejected" && <p className="mb-3 text-[15px] text-mute">You marked the last payment as not confirmed. The client can send details again.</p>}
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-primary" disabled={!!busy} onClick={() => run("confirm", { action: "confirm_payment" })}>
              {busy === "confirm" ? "Approving…" : "Confirm payment"}
            </button>
            {payment === "submitted" && !rejecting && (
              <button className="btn btn-danger" onClick={() => setRejecting(true)}>Money not received</button>
            )}
          </div>
          {rejecting && (
            <div className="mt-3 space-y-2">
              <label htmlFor="reject-note" className="label">Tell the client why</label>
              <input id="reject-note" className="input" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="For example: the amount is ₦5,000 short" />
              <div className="flex gap-2">
                <button className="btn btn-danger btn-sm" disabled={!!busy || !note.trim()} onClick={() => run("reject", { action: "reject_payment", note: note.trim() })}>
                  {busy === "reject" ? "Sending…" : "Reject payment"}
                </button>
                <button className="btn btn-ghost btn-sm" onClick={() => setRejecting(false)}>Cancel</button>
              </div>
            </div>
          )}
        </div>
      )}

      {payment === "approved" && (status === "accepted" || status === "out_for_delivery") && (
        <div>
          <h3 className="mb-2 font-sans text-[15px] font-semibold tracking-normal text-ink">Delivery</h3>
          <div className="flex flex-wrap gap-2">
            {status === "accepted" && (
              <button className="btn btn-primary" disabled={!!busy} onClick={() => run("out", { action: "set_status", status: "out_for_delivery" })}>
                {busy === "out" ? "Updating…" : "Mark out for delivery"}
              </button>
            )}
            <button className="btn btn-ghost" disabled={!!busy} onClick={() => run("done", { action: "set_status", status: "delivered" })}>
              {busy === "done" ? "Updating…" : "Mark delivered"}
            </button>
          </div>
        </div>
      )}

      {status === "delivered" && payment === "approved" && <p className="text-[15px] font-semibold text-ok">Paid and delivered. Nothing left to do.</p>}
      {error && <p role="alert" className="rounded-lg bg-bad-soft px-3.5 py-2.5 text-sm font-semibold text-bad">{error}</p>}
    </div>
  );
}
