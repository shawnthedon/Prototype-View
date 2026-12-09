import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type Block = Record<string, unknown>;
function asText(value: unknown) {
  return typeof value === "string" || typeof value === "number" ? String(value) : "";
}

export default async function ProjectDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: project } = await supabase.from("projects").select("*").eq("slug", slug).maybeSingle();
  if (!project) notFound();

  const blocks = Array.isArray(project.blocks)
    ? project.blocks.filter((value): value is Record<string, unknown> => Boolean(value) && typeof value === "object" && !Array.isArray(value))
    : [];
  const metrics = Array.isArray(project.metrics)
    ? project.metrics.filter((value): value is Record<string, unknown> => Boolean(value) && typeof value === "object" && !Array.isArray(value))
    : [];
  return <main className="shell">
    <header className="topbar"><Link href="/" className="brand">Prototype-View</Link><Link href="/">Back to projects</Link></header>
    <section className="hero" style={{ paddingBottom: 42 }}>
      <div className="eyebrow">{project.status ?? "Project"} · Case study</div>
      <h1>{project.title}</h1>
      {project.tagline && <p>{project.tagline}</p>}
      {project.description && <p>{project.description}</p>}
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 20 }}>
        {project.live_url && <a className="button" href={project.live_url} target="_blank" rel="noreferrer">Live project ↗</a>}
        {project.repo_url && <a className="button secondary" href={project.repo_url} target="_blank" rel="noreferrer">Source repository ↗</a>}
      </div>
    </section>
    {metrics.length > 0 && <section className="grid">
      {metrics.map((metric, index) => <article className="panel" key={asText(metric.id) || index}>
        <div className="eyebrow">{asText(metric.label) || "Metric"}</div>
        <h2>{asText(metric.value)}</h2>
        {asText(metric.description) && <p className="muted">{asText(metric.description)}</p>}
      </article>)}
    </section>}
    <section style={{ display: "grid", gap: 14, paddingBottom: 64 }}>
      {blocks.map((block, index) => {
        const type = asText(block.type || block.kind || block.block_type).toLowerCase();
        const heading = asText(block.title || block.heading);
        const body = asText(block.body || block.content || block.description);
        const items = Array.isArray(block.items) ? block.items : [];
        return <article className="panel" key={asText(block.id) || index}>
          {heading && <h2>{heading}</h2>}
          {body && <p style={{ color: "var(--text-secondary)", lineHeight: 1.7 }}>{body}</p>}
          {items.length > 0 && <ul>{items.map((item, itemIndex) => <li key={itemIndex}>{asText(item)}</li>)}</ul>}
          {!heading && !body && items.length === 0 && <p className="muted">Section: {type || "content"}</p>}
        </article>;
      })}
      {blocks.length === 0 && <div className="panel"><p className="muted">The project case study is being assembled.</p></div>}
    </section>
  </main>;
}