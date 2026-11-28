"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function CancelOrder({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function cancel() {
    setBusy(true);
    setError("");
    const res = await fetch(`/api/orders/${orderId}/cancel`, { method: "POST" });
    if (res.ok) {
      router.refresh();
      return;
    }
    const data = await res.json().catch(() => ({}));
    setError(data.error ?? "Could not cancel the order.");
    setBusy(false);
  }

  if (!confirming) {
    return (
      <button type="button" className="btn btn-danger btn-sm" onClick={() => setConfirming(true)}>
        Cancel order
      </button>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Confirm cancel">
      <span className="text-sm font-semibold text-ink">Cancel this order?</span>
      <button type="button" className="btn btn-danger btn-sm" onClick={cancel} disabled={busy}>
        {busy ? "Cancelling…" : "Yes, cancel it"}
      </button>
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirming(false)} disabled={busy}>
        Keep order
      </button>
      {error && <p role="alert" className="w-full text-sm font-semibold text-bad">{error}</p>}
    </div>
  );
}
