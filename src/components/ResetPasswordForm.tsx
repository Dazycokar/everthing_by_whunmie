"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { PasswordField } from "./PasswordField";

export function ResetPasswordForm({ token }: { token: string }) {
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password: form.get("password"), confirmPassword: form.get("confirmPassword") }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) setError(data.error ?? "Could not reset your password. Request a new link.");
      else setDone(true);
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    }
    setBusy(false);
  }

  if (!token) {
    return (
      <div className="mx-auto w-full max-w-md">
        <h1 className="text-3xl sm:text-4xl">Reset your password</h1>
        <p className="mt-3 text-mute">This reset link is invalid or expired. Request a new one to continue.</p>
        <Link href="/forgot-password" className="btn btn-primary mt-6">Request a new link</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-md">
      <h1 className="text-3xl sm:text-4xl">Choose a new password</h1>
      <p className="mt-2 text-mute">Use at least 8 characters.</p>
      {done ? (
        <div className="panel mt-8 space-y-4 p-6 sm:p-7" role="status">
          <p className="text-[15px] text-ink">Your password has been updated. Log in with your new password.</p>
          <Link href="/login" className="btn btn-primary w-full">Log in</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="panel mt-8 space-y-5 p-6 sm:p-7">
          <PasswordField id="password" name="password" label="New password" autoComplete="new-password" minLength={8} />
          <PasswordField id="confirmPassword" name="confirmPassword" label="Confirm new password" autoComplete="new-password" minLength={8} />
          {error && <p role="alert" className="rounded-lg bg-bad-soft px-3.5 py-2.5 text-sm font-semibold text-bad">{error}</p>}
          <button type="submit" className="btn btn-primary w-full" disabled={busy}>{busy ? "Updating…" : "Update password"}</button>
        </form>
      )}
    </div>
  );
}