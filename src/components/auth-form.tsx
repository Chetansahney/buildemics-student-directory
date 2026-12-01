"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login, signup, type AuthState } from "@/app/actions/auth";

export function AuthForm({ mode, next }: { mode: "login" | "signup"; next?: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(mode === "login" ? login : signup, undefined);
  return (
    <form action={action} className="space-y-4">
      {next && <input type="hidden" name="next" value={next} />}
      <div>
        <label htmlFor="email" className="label">Email</label>
        <input id="email" name="email" type="email" required autoComplete="email" className="input" placeholder="you@school.org" />
      </div>
      <div>
        <label htmlFor="password" className="label">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          className="input"
          placeholder={mode === "signup" ? "At least 8 characters" : ""}
        />
      </div>
      {state?.error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-[13px] text-red-700">{state.error}</p>}
      <button className="btn-primary h-10 w-full" disabled={pending}>
        {pending ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}
      </button>
      <p className="text-center text-[13px] text-muted">
        {mode === "login" ? (
          <>New here? <Link className="font-medium text-accent hover:underline" href="/signup">Create a profile</Link></>
        ) : (
          <>Already have an account? <Link className="font-medium text-accent hover:underline" href="/login">Log in</Link></>
        )}
      </p>
    </form>
  );
}
