"use client";

import { useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const search = useSearchParams();

  async function sendMagicLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const supabase = createClient();
    const next = search.get("next") || "/";
    const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/";
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}` }
    });
    setMessage(error ? error.message : "Check your email for the secure sign-in link.");
    setBusy(false);
  }

  async function signInWithGitHub() {
    setBusy(true);
    const supabase = createClient();
    const next = search.get("next") || "/";
    const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/";
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "github",
      options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}` }
    });
    if (error) setMessage(error.message);
    setBusy(false);
  }

  return <div className="panel">
    <form className="form" onSubmit={sendMagicLink}>
      <label className="field">Email address<input type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label>
      <button className="button" type="submit" disabled={busy}>{busy ? "Sending…" : "Send magic link"}</button>
    </form>
    <div style={{ margin: "18px 0", color: "var(--text-muted)", fontSize: 12 }}>OR</div>
    <button className="button secondary" type="button" disabled={busy} onClick={signInWithGitHub}>Continue with GitHub</button>
    {message && <p className="muted" role="status">{message}</p>}
  </div>;
}