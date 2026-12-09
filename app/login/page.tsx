import { Suspense } from "react";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return <main className="shell">
    <header className="topbar"><a className="brand" href="/">Prototype-View</a><a className="nav" href="/">Back to workstation</a></header>
    <section className="hero" style={{ maxWidth: 560 }}>
      <div className="eyebrow">Authentication</div>
      <h1>Sign in to your workspace.</h1>
      <p>Use a secure email link or your connected GitHub account.</p>
      <Suspense fallback={<p className="muted">Loading sign-in…</p>}><LoginForm /></Suspense>
    </section>
  </main>;
}