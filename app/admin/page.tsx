import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ProjectManager } from "./project-manager";
import { StudioSettings } from "./studio-settings";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) redirect("/login");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/admin");

  const [{ data: profile }, { data: projects }, { data: config }, { data: taxonomies }] = await Promise.all([
    supabase.from("profiles").select("role, full_name").eq("id", user.id).maybeSingle(),
    supabase.from("projects").select("*").eq("owner_id", user.id).order("created_at", { ascending: false }),
    supabase.from("site_config").select("*").eq("id", 1).maybeSingle(),
    supabase.from("taxonomies").select("*").order("sort_order")
  ]);

  return <main className="shell">
    <header className="topbar"><Link className="brand" href="/">Prototype-View</Link><nav className="nav"><Link href="/">Workstation</Link><span>{user.email}</span></nav></header>
    <section className="hero" style={{ paddingBottom: 42 }}>
      <div className="eyebrow">Studio / Project management</div>
      <h1>Manage the work.</h1>
      <p>Create projects, manage publication state and send collaborator invitations. Access is enforced by Supabase RLS.</p>
    </section>
    <ProjectManager userId={user.id} projects={projects ?? []} />
    <StudioSettings config={config} taxonomies={taxonomies ?? []} canManage={profile?.role === "admin" || profile?.role === "owner"} />
  </main>;
}