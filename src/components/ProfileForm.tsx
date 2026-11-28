"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export function ProfileForm({ user, showAddress }: { user: { name: string; email: string; phone: string; address: string }; showAddress: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setSaved(false);
    const f = new FormData(e.currentTarget);
    const payload = {
      name: f.get("name"),
      phone: f.get("phone"),
      address: showAddress ? f.get("address") : user.address,
      currentPassword: f.get("currentPassword") || undefined,
      newPassword: f.get("newPassword") || undefined,
    };
    const res = await fetch("/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error ?? "Could not save your details.");
      return;
    }
    setSaved(true);
    (e.target as HTMLFormElement).querySelectorAll<HTMLInputElement>("input[type=password]").forEach((i) => (i.value = ""));
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="panel max-w-2xl space-y-5 p-6 sm:p-7">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className="label">Full name</label>
          <input id="name" name="name" defaultValue={user.name} required className="input" />
        </div>
        <div>
          <label htmlFor="phone" className="label">Phone number</label>
          <input id="phone" name="phone" type="tel" defaultValue={user.phone} className="input" />
        </div>
      </div>
      <div>
        <label htmlFor="email" className="label">Email address</label>
        <input id="email" value={user.email} disabled className="input bg-porcelain" />
        <p className="hint">Your email is how you log in, so it cannot be changed here.</p>
      </div>
      {showAddress && (
        <div>
          <label htmlFor="address" className="label">Default delivery address</label>
          <input id="address" name="address" defaultValue={user.address} className="input" />
        </div>
      )}

      <fieldset className="space-y-5 border-t border-line pt-5">
        <legend className="font-display text-lg font-bold text-deep">Change password</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="currentPassword" className="label">Current password</label>
            <input id="currentPassword" name="currentPassword" type="password" autoComplete="current-password" className="input" />
          </div>
          <div>
            <label htmlFor="newPassword" className="label">New password</label>
            <input id="newPassword" name="newPassword" type="password" autoComplete="new-password" minLength={8} className="input" />
          </div>
        </div>
        <p className="hint">Leave these empty to keep your current password.</p>
      </fieldset>

      {error && <p role="alert" className="rounded-lg bg-bad-soft px-3.5 py-2.5 text-sm font-semibold text-bad">{error}</p>}
      {saved && <p role="status" className="rounded-lg bg-ok-soft px-3.5 py-2.5 text-sm font-semibold text-ok">Saved.</p>}
      <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
    </form>
  );
}
