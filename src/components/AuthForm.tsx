"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { PasswordField } from "./PasswordField";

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
            <div className="flex items-center gap-2">
              <span className="grid h-11 shrink-0 place-items-center border border-line bg-porcelain px-3 font-semibold text-ink">+234</span>
              <input id="phone" name="phone" type="tel" autoComplete="tel-national" className="input" placeholder="801 234 5678" />
            </div>
            <p className="hint">Enter a Nigerian number; the +234 country code is saved automatically.</p>
          </div>
        )}
        <PasswordField
          id="password"
          name="password"
          label="Password"
          autoComplete={isSignup ? "new-password" : "current-password"}
          minLength={isSignup ? 8 : undefined}
          hint={isSignup ? "At least 8 characters." : undefined}
        />
        {isSignup && (
          <PasswordField id="confirmPassword" name="confirmPassword" label="Confirm password" autoComplete="new-password" minLength={8} />
        )}
        {!isSignup && (
          <p className="-mt-2 text-right text-sm">
            <Link href="/forgot-password" className="font-semibold text-glaze hover:underline">Forgot password?</Link>
          </p>
        )}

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
