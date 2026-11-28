"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

function safeNext(next?: string) {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : undefined;
}

export function AuthForm({ mode, next }: { mode: "login" | "signup"; next?: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isSignup = mode === "signup";
  const target = safeNext(next);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const form = new FormData(e.currentTarget);
    const payload = Object.fromEntries(form.entries());
    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Something went wrong. Try again.");
        setBusy(false);
        return;
      }
      router.push(target ?? (data.role === "admin" ? "/admin" : "/dashboard"));
      router.refresh();
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
      setBusy(false);
    }
  }

  const other = isSignup ? "/login" : "/signup";
  const otherWithNext = target ? `${other}?next=${encodeURIComponent(target)}` : other;

  return (
    <div className="mx-auto w-full max-w-md">
      <h1 className="text-3xl sm:text-4xl">{isSignup ? "Create your account" : "Welcome back"}</h1>
      <p className="mt-2 text-mute">
        {isSignup ? "Track your orders, pay by transfer and message Whunmie in one place." : "Log in to see your orders and messages."}
      </p>

      <form onSubmit={submit} className="panel mt-8 space-y-5 p-6 sm:p-7" noValidate>
        {isSignup && (
          <div>
            <label htmlFor="name" className="label">Full name</label>
            <input id="name" name="name" autoComplete="name" required className="input" />
          </div>
        )}
        <div>
          <label htmlFor="email" className="label">Email address</label>
          <input id="email" name="email" type="email" autoComplete="email" required className="input" />
        </div>
        {isSignup && (
          <div>
            <label htmlFor="phone" className="label">Phone number</label>
            <input id="phone" name="phone" type="tel" autoComplete="tel" className="input" placeholder="For delivery updates" />
          </div>
        )}
        <div>
          <label htmlFor="password" className="label">Password</label>
          <input id="password" name="password" type="password" autoComplete={isSignup ? "new-password" : "current-password"} required minLength={isSignup ? 8 : undefined} className="input" />
          {isSignup && <p className="hint">At least 8 characters.</p>}
        </div>

        {error && (
          <p role="alert" className="rounded-lg bg-bad-soft px-3.5 py-2.5 text-sm font-semibold text-bad">
            {error}
          </p>
        )}

        <button type="submit" className="btn btn-primary w-full" disabled={busy}>
          {busy ? (isSignup ? "Creating account…" : "Logging in…") : isSignup ? "Create account" : "Log in"}
        </button>
      </form>

      <p className="mt-6 text-center text-[15px] text-mute">
        {isSignup ? "Already have an account? " : "New here? "}
        <Link href={otherWithNext} className="font-semibold text-glaze hover:underline">
          {isSignup ? "Log in" : "Create an account"}
        </Link>
      </p>
    </div>
  );
}
