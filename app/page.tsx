import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { InviteInbox } from "@/components/invite-inbox";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
  if (!configured) {
    return <main className="shell"><header className="topbar"><span className="brand">Prototype-View</span></header><section className="hero"><div className="eyebrow">Configuration required</div><h1>Connect the workstation.</h1><p>Add the Supabase URL and publishable key to your local environment, then restart the application.</p><div className="notice">Required: NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Never add a service-role key to the browser environment.</div></section></main>;
  }

  const supabase = await createClient();
  const [{ data: projects }, { data: config }, { data: { user } }] = await Promise.all([
    supabase.from("projects").select("*").eq("is_published", true).order("sort_index").order("created_at", { ascending: false }),
    supabase.from("site_config").select("*").eq("id", 1).maybeSingle(),
    supabase.auth.getUser()
  ]);

  let invites: Array<{ id: string; project_id: string; role: string; expires_at: string | null }> = [];
  if (user?.email) {
    const { data } = await supabase.from("project_invites")
      .select("id, project_id, role, expires_at")
      .eq("invitee_email", user.email)
      .eq("status", "pending");
    invites = data ?? [];
  }

  return (
    <main className="shell">
      <header className="topbar">
        <Link href="/" className="brand">Prototype-View</Link>
        <nav className="nav" aria-label="Main navigation">
          <a href="#projects">Projects</a>
          <Link href="/admin">Studio</Link>
          {user ? <span>{user.email}</span> : <Link href="/login">Sign in</Link>}
        </nav>
      </header>
      <section className="hero">
        <div className="eyebrow">Spatial workstation · Portfolio platform</div>
        <h1>{config?.hero_copy && typeof config.hero_copy === "object" && "headline" in config.hero_copy ? String(config.hero_copy.headline) : "A live view of work in motion."}</h1>
        <p>{config?.hero_copy && typeof config.hero_copy === "object" && "subheadline" in config.hero_copy ? String(config.hero_copy.subheadline) : "Selected projects, working systems and the engineering behind them — presented as an evolving workstation."}</p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 24 }}>
          <a className="button" href="#projects">Explore projects</a>
          <Link className="button secondary" href="/admin">Open studio</Link>
        </div>
      </section>
      {invites.length > 0 && <InviteInbox invites={invites} />}
      <section id="projects">
        <div className="section-head"><h2>Selected projects</h2><span className="muted">{projects?.length ?? 0} published</span></div>
        {projects?.length ? <div className="grid">{projects.map((project) => (
          <article className="panel project-card" key={project.id}>
            <div className="status">{project.status?.toUpperCase() ?? "PROJECT"}</div>
            <h3>{project.slug ? <Link href={`/projects/${project.slug}`}>{project.title}</Link> : project.title}</h3>
            {project.tagline && <p>{project.tagline}</p>}
            <p>{project.description ?? "Project details are being prepared."}</p>
            <div className="tag-row">{(project.stack_tags ?? []).slice(0, 3).map((tag) => <span className="tag" key={tag}>{tag}</span>)}</div>
            {project.live_url && <a className="muted" href={project.live_url} target="_blank" rel="noreferrer">Open live project ↗</a>}
          </article>
        ))}</div> : <div className="panel"><p className="muted">No published projects yet. Sign in to create and publish your first project.</p></div>}
      </section>
      <footer className="footer">Prototype-View · {config?.availability_status ?? "available"} · Built on Next.js and Supabase</footer>
    </main>
  );
}