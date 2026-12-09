import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ProjectManager } from "./project-manager";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) redirect("/login");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/admin");

  const [{ data: profile }, { data: projects }, { data: config }] = await Promise.all([
    supabase.from("profiles").select("role, full_name").eq("id", user.id).maybeSingle(),
    supabase.from("projects").select("*").eq("owner_id", user.id).order("created_at", { ascending: false }),
    supabase.from("site_config").select("*").eq("id", 1).maybeSingle()
  ]);

  return <main className="shell">
    <header className="topbar"><Link className="brand" href="/">Prototype-View</Link><nav className="nav"><Link href="/">Workstation</Link><span>{user.email}</span></nav></header>
    <section className="hero" style={{ paddingBottom: 42 }}>
      <div className="eyebrow">Studio / Project management</div>
      <h1>Manage the work.</h1>
      <p>Create projects, manage publication state and send collaborator invitations. Access is enforced by Supabase RLS.</p>
    </section>
    <ProjectManager userId={user.id} projects={projects ?? []} />
    {profile?.role === "admin" || profile?.role === "owner" ? (
      <section className="panel" style={{ margin: "28px 0 60px" }}>
        <div className="eyebrow">Admin controls</div><h2>Global configuration</h2>
        <p className="muted">Current density: {config?.default_density ?? "editorial"} · Accent: {config?.accent_color ?? "#38bdf8"} · Availability: {config?.availability_status ?? "available"}</p>
        <p className="muted">Global configuration and taxonomy write controls are protected by the admin role.</p>
      </section>
    ) : <p className="muted" style={{ margin: "28px 0 60px" }}>Global site configuration is restricted to administrators.</p>}
  </main>;
}