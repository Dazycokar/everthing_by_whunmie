"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { Settings } from "@/lib/db";

export function SettingsForm({ settings }: { settings: Settings }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [autoReply, setAutoReply] = useState(settings.chat.autoReply);
  const [useHours, setUseHours] = useState(settings.chat.useHours);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setSaved(false);
    const f = new FormData(e.currentTarget);
    const res = await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        storeName: f.get("storeName"),
        bankName: f.get("bankName"),
        accountName: f.get("accountName"),
        accountNumber: f.get("accountNumber"),
        deliveryFee: Number(f.get("deliveryFee")),
        phone: f.get("phone"),
        chat: {
          autoReply,
          awayMessage: f.get("awayMessage"),
          useHours,
          openTime: f.get("openTime"),
          closeTime: f.get("closeTime"),
          days: f.getAll("days").map(Number),
        },
      }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error ?? "Could not save the settings.");
      return;
    }
    setSaved(true);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="max-w-2xl space-y-6">
      <section className="panel space-y-5 p-6 sm:p-7">
        <div>
          <h2 className="text-xl">Where clients send money</h2>
          <p className="mt-1 text-[15px] text-mute">These details show on the payment page. Double-check the account number.</p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="bankName" className="label">Bank name</label>
            <input id="bankName" name="bankName" defaultValue={settings.bankName} required className="input" />
          </div>
          <div>
            <label htmlFor="accountNumber" className="label">Account number</label>
            <input id="accountNumber" name="accountNumber" inputMode="numeric" maxLength={10} defaultValue={settings.accountNumber} required className="input" />
          </div>
        </div>
        <div>
          <label htmlFor="accountName" className="label">Account name</label>
          <input id="accountName" name="accountName" defaultValue={settings.accountName} required className="input" />
        </div>
      </section>

      <section className="panel space-y-5 p-6 sm:p-7">
        <h2 className="text-xl">Store</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="storeName" className="label">Store name</label>
            <input id="storeName" name="storeName" defaultValue={settings.storeName} required className="input" />
          </div>
          <div>
            <label htmlFor="phone" className="label">Phone number (optional)</label>
            <input id="phone" name="phone" type="tel" defaultValue={settings.phone} className="input" />
          </div>
        </div>
        <div className="max-w-xs">
          <label htmlFor="deliveryFee" className="label">Delivery fee (₦)</label>
          <input id="deliveryFee" name="deliveryFee" inputMode="numeric" defaultValue={settings.deliveryFee} required className="input" />
          <p className="hint">Added to every order. Use 0 for free delivery.</p>
        </div>
      </section>

      <section className="panel space-y-5 p-6 sm:p-7">
        <div>
          <h2 className="text-xl">Chat and away messages</h2>
          <p className="mt-1 text-[15px] text-mute">
            You count as away when you press &ldquo;Set me as away&rdquo; on the Messages page, when you are outside the hours below, or when the admin area has not been open for 10 minutes.
          </p>
        </div>

        <label className="flex items-start gap-3 text-[15px] font-semibold">
          <input type="checkbox" checked={autoReply} onChange={(e) => setAutoReply(e.target.checked)} className="mt-1 h-4 w-4 accent-[#1F3FBF]" />
          <span>
            Send an automatic reply when I am away
            <span className="block text-sm font-normal text-mute">A client gets it once, then not again for 6 hours unless you have written to them.</span>
          </span>
        </label>

        <div>
          <label htmlFor="awayMessage" className="label">Away message</label>
          <textarea id="awayMessage" name="awayMessage" rows={4} maxLength={500} defaultValue={settings.chat.awayMessage} required className="input" />
        </div>

        <label className="flex items-start gap-3 text-[15px] font-semibold">
          <input type="checkbox" checked={useHours} onChange={(e) => setUseHours(e.target.checked)} className="mt-1 h-4 w-4 accent-[#1F3FBF]" />
          <span>
            I only reply during set hours
            <span className="block text-sm font-normal text-mute">Outside these hours clients see you as away, even if the admin area is open. Times are Lagos time.</span>
          </span>
        </label>

        {/* Kept in the page when hidden so the times and days are still sent. */}
        <div className={useHours ? "space-y-5 rounded-lg border border-line bg-porcelain/60 p-4" : "hidden"}>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="openTime" className="label">Opens at</label>
              <input id="openTime" name="openTime" type="time" defaultValue={settings.chat.openTime} required className="input" />
            </div>
            <div>
              <label htmlFor="closeTime" className="label">Closes at</label>
              <input id="closeTime" name="closeTime" type="time" defaultValue={settings.chat.closeTime} required className="input" />
            </div>
          </div>
          <fieldset>
            <legend className="label">Days you reply</legend>
            <div className="flex flex-wrap gap-2">
              {[
                [1, "Mon"],
                [2, "Tue"],
                [3, "Wed"],
                [4, "Thu"],
                [5, "Fri"],
                [6, "Sat"],
                [0, "Sun"],
              ].map(([value, label]) => (
                <label key={value} className="flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-1.5 text-sm font-semibold">
                  <input type="checkbox" name="days" value={value} defaultChecked={settings.chat.days.includes(Number(value))} className="h-4 w-4 accent-[#1F3FBF]" />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      </section>

      {error && <p role="alert" className="rounded-lg bg-bad-soft px-3.5 py-2.5 text-sm font-semibold text-bad">{error}</p>}
      {saved &&<p role="status" className="rounded-lg bg-ok-soft px-3.5 py-2.5 text-sm font-semibold text-ok">Saved. The payment page now shows these details.</p>}
      <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? "Saving…" : "Save settings"}</button>
    </form>
  );
}
