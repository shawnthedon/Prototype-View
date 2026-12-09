"use client";

import { useState } from "react";
import type { Tables } from "@/types/supabase";
import { createClient } from "@/lib/supabase/client";

type Project = Tables<"projects">;

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function ProjectManager({ userId, projects: initialProjects }: { userId: string; projects: Project[] }) {
  const [projects, setProjects] = useState(initialProjects);
  const [title, setTitle] = useState("");
  const [tagline, setTagline] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function createProject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const supabase = createClient();
    const { data, error } = await supabase.from("projects").insert({
      owner_id: userId,
      title,
      slug: slugify(title),
      tagline: tagline || null,
      status: "prototype",
      visibility: "draft",
      is_published: false
    }).select("*").single();
    if (error) setMessage(error.message);
    else if (data) {
      setProjects((current) => [data, ...current]);
      setTitle("");
      setTagline("");
      setMessage("Project created as a private draft.");
    }
    setBusy(false);
  }

  async function setPublished(project: Project, publish: boolean) {
    setBusy(true);
    setMessage("");
    const supabase = createClient();
    const { error } = await supabase.from("projects").update({
      visibility: publish ? "published" : "draft",
      is_published: publish
    }).eq("id", project.id);
    if (error) setMessage(error.message);
    else setProjects((current) => current.map((item) => item.id === project.id
      ? { ...item, visibility: publish ? "published" : "draft", is_published: publish }
      : item));
    setBusy(false);
  }

  async function deleteProject(project: Project) {
    if (!window.confirm(`Delete "${project.title}"? This cannot be undone.`)) return;
    setBusy(true);
    const supabase = createClient();
    const { error } = await supabase.from("projects").delete().eq("id", project.id);
    if (error) setMessage(error.message);
    else setProjects((current) => current.filter((item) => item.id !== project.id));
    setBusy(false);
  }

  return <section style={{ paddingBottom: 60 }}>
    <div className="panel">
      <div className="section-head"><h2>Create a project</h2><span className="muted">Private by default</span></div>
      <form className="form" onSubmit={createProject}>
        <label className="field">Project title<input required maxLength={100} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Project name" /></label>
        <label className="field">Tagline<input maxLength={180} value={tagline} onChange={(event) => setTagline(event.target.value)} placeholder="A concise project summary" /></label>
        <button className="button" disabled={busy || !title.trim()}>{busy ? "Saving…" : "Create draft"}</button>
      </form>
      {message && <p className="muted" role="status">{message}</p>}
    </div>
    <div className="section-head"><h2>Your projects</h2><span className="muted">{projects.length} total</span></div>
    <div className="grid">
      {projects.map((project) => <article className="panel project-card" key={project.id}>
        <div className="status">{project.is_published ? "PUBLISHED" : "DRAFT"}</div>
        <h3>{project.title}</h3>
        <p>{project.tagline ?? project.description ?? "No summary yet."}</p>
        <div className="tag-row">
          <button className="button secondary" disabled={busy} onClick={() => setPublished(project, !project.is_published)}>{project.is_published ? "Unpublish" : "Publish"}</button>
          <button className="button secondary" disabled={busy} onClick={() => deleteProject(project)}>Delete</button>
        </div>
      </article>)}
    </div>
  </section>;
}