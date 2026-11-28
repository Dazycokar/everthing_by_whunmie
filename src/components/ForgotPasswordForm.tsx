"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

export function ForgotPasswordForm() {
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.get("email") }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) setError(data.error ?? "Could not request a reset link. Try again.");
      else setSent(true);
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    }
    setBusy(false);
  }

  return (
    <div className="mx-auto w-full max-w-md">
      <h1 className="text-3xl sm:text-4xl">Reset your password</h1>
      <p className="mt-2 text-mute">Enter the email address on your account and we’ll send a reset link.</p>
      {sent ? (
        <div className="panel mt-8 space-y-4 p-6 sm:p-7" role="status">
          <p className="text-[15px] text-ink">If an account exists for that email, a reset link will be sent. Check your inbox and spam folder.</p>
          <Link href="/login" className="btn btn-primary w-full">Back to log in</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="panel mt-8 space-y-5 p-6 sm:p-7">
          <div>
            <label htmlFor="email" className="label">Email address</label>
            <input id="email" name="email" type="email" autoComplete="email" required className="input" />
          </div>
          {error && <p role="alert" className="rounded-lg bg-bad-soft px-3.5 py-2.5 text-sm font-semibold text-bad">{error}</p>}
          <button type="submit" className="btn btn-primary w-full" disabled={busy}>{busy ? "Sending…" : "Send reset link"}</button>
          <p className="text-center text-sm text-mute"><Link href="/login" className="font-semibold text-glaze hover:underline">Back to log in</Link></p>
        </form>
      )}
    </div>
  );
}