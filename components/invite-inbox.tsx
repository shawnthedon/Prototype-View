"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Invite = { id: string; project_id: string; role: string; expires_at: string | null };

export function InviteInbox({ invites: initialInvites }: { invites: Invite[] }) {
  const [invites, setInvites] = useState(initialInvites);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  async function respond(id: string, status: "accepted" | "declined") {
    setBusy(id);
    setMessage("");
    const supabase = createClient();
    const { error } = await supabase.from("project_invites").update({ status }).eq("id", id);
    if (error) setMessage(error.message);
    else {
      setInvites((current) => current.filter((invite) => invite.id !== id));
      setMessage(status === "accepted" ? "Invitation accepted." : "Invitation declined.");
    }
    setBusy(null);
  }

  if (!invites.length) return null;
  return (
    <section className="panel" aria-labelledby="invite-heading" style={{ marginBottom: 30 }}>
      <div className="section-head"><h2 id="invite-heading">Project invitations</h2><span className="muted">{invites.length} pending</span></div>
      {invites.map((invite) => (
        <div key={invite.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, padding: "12px 0", borderTop: "1px solid var(--border-subtle)" }}>
          <div><strong>Project collaboration</strong><div className="muted">Role: {invite.role} · Expires {invite.expires_at ? new Date(invite.expires_at).toLocaleDateString() : "not specified"}</div></div>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="button" disabled={busy === invite.id} onClick={() => respond(invite.id, "accepted")}>Accept</button>
            <button className="button secondary" disabled={busy === invite.id} onClick={() => respond(invite.id, "declined")}>Decline</button>
          </div>
        </div>
      ))}
      {message && <p className="muted" role="status">{message}</p>}
    </section>
  );
}