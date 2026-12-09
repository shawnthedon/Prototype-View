"use client";

import { useState, type FormEvent } from "react";
import type { Tables } from "@/types/supabase";
import { createClient } from "@/lib/supabase/client";

type SiteConfig = Tables<"site_config">;
type Taxonomy = Tables<"taxonomies">;

export function StudioSettings({ config, taxonomies, canManage }: { config: SiteConfig | null; taxonomies: Taxonomy[]; canManage: boolean }) {
  const [density, setDensity] = useState(config?.default_density ?? "editorial");
  const [accent, setAccent] = useState(config?.accent_color ?? "#38bdf8");
  const [availability, setAvailability] = useState(config?.availability_status ?? "available");
  const copy = config?.hero_copy && typeof config.hero_copy === "object" && !Array.isArray(config.hero_copy) ? config.hero_copy as Record<string, unknown> : {};
  const [headline, setHeadline] = useState(String(copy.headline ?? "A live view of work in motion."));
  const [subheadline, setSubheadline] = useState(String(copy.subheadline ?? "Selected projects, working systems and the engineering behind them."));
  const [items, setItems] = useState(taxonomies);
  const [label, setLabel] = useState("");
  const [kind, setKind] = useState<"category" | "stack_tag">("category");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function saveConfig(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    const supabase = createClient();
    const { error } = await supabase.from("site_config").update({
      default_density: density,
      accent_color: accent,
      availability_status: availability,
      hero_copy: { headline, subheadline }
    }).eq("id", 1);
    setMessage(error ? error.message : "Global configuration saved.");
    setBusy(false);
  }

  async function addTaxonomy(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const slug = label.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    if (!slug) return;
    setBusy(true);
    const supabase = createClient();
    const { data, error } = await supabase.from("taxonomies").insert({ label: label.trim(), slug, type: kind }).select("*").single();
    if (error) setMessage(error.message);
    else if (data) { setItems((current) => [...current, data].sort((a,b) => a.sort_order - b.sort_order)); setLabel(""); setMessage("Taxonomy added."); }
    setBusy(false);
  }

  async function removeTaxonomy(id: string) {
    setBusy(true);
    const supabase = createClient();
    const { error } = await supabase.from("taxonomies").delete().eq("id", id);
    if (error) setMessage(error.message);
    else setItems((current) => current.filter((item) => item.id !== id));
    setBusy(false);
  }

  return <section className="panel" style={{ margin: "28px 0 60px" }}>
    <div className="eyebrow">Admin Studio</div>
    <h2>Global configuration</h2>
    {!canManage ? <p className="muted">Read-only. An administrator or owner role is required to change global settings.</p> : <>
      <form className="form" onSubmit={saveConfig}>
        <label className="field">Default density<select value={density} onChange={(event) => setDensity(event.target.value)}><option value="editorial">Editorial</option><option value="compact">Compact</option></select></label>
        <label className="field">Accent colour<input type="color" value={accent} onChange={(event) => setAccent(event.target.value)} /></label>
        <label className="field">Availability status<select value={availability} onChange={(event) => setAvailability(event.target.value)}><option value="available">Available</option><option value="limited">Limited</option><option value="unavailable">Unavailable</option></select></label>
        <label className="field">Hero headline<input value={headline} onChange={(event) => setHeadline(event.target.value)} maxLength={160} /></label>
        <label className="field">Hero subheadline<input value={subheadline} onChange={(event) => setSubheadline(event.target.value)} maxLength={320} /></label>
        <button className="button" disabled={busy}>Save site configuration</button>
      </form>
      <div className="section-head"><h3>Filter taxonomies</h3><span className="muted">{items.length} items</span></div>
      <form className="form" onSubmit={addTaxonomy}>
        <label className="field">Label<input required value={label} onChange={(event) => setLabel(event.target.value)} placeholder="e.g. SaaS, Next.js" /></label>
        <label className="field">Type<select value={kind} onChange={(event) => setKind(event.target.value as "category" | "stack_tag")}><option value="category">Category</option><option value="stack_tag">Stack tag</option></select></label>
        <button className="button secondary" disabled={busy || !label.trim()}>Add taxonomy</button>
      </form>
      <div style={{ display: "grid", gap: 8, marginTop: 16 }}>
        {items.map((item) => <div key={item.id} style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", borderTop: "1px solid var(--border-subtle)", paddingTop: 8 }}>
          <span>{item.label} <span className="muted">· {item.type}</span></span>
          <button className="button secondary" disabled={busy} onClick={() => removeTaxonomy(item.id)}>Remove</button>
        </div>)}
      </div>
    </>}
    {message && <p className="muted" role="status">{message}</p>}
  </section>;
}