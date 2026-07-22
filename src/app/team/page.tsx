"use client";

import { useEffect, useMemo, useState } from "react";
import { TeamMember, Override, Appointment, WeeklyHours, WEEKDAYS, colorForId, initials } from "@/lib/types";

type Tab = "overview" | "schedule" | "availability";

function emptySchedule(): WeeklyHours {
  return Object.fromEntries(WEEKDAYS.map((d) => [d, []])) as WeeklyHours;
}

export default function TeamPage() {
  const [team, setTeam] = useState<TeamMember[] | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("overview");
  const [showAddForm, setShowAddForm] = useState(false);

  function reload() {
    Promise.all([
      fetch("/api/team").then((r) => r.json()),
      fetch("/api/appointments").then((r) => r.json()),
    ])
      .then(([t, a]) => {
        if (t.error) throw new Error(t.error);
        setTeam(t.teamMembers ?? []);
        setAppointments(a.appointments ?? []);
      })
      .catch((e) => setError(e.message));
  }

  useEffect(reload, []);

  const selected = team?.find((m) => m.id === selectedId) ?? null;

  if (error) return <p style={{ color: "var(--color-accent-700)" }}>{error}</p>;
  if (!team) return <p className="text-muted">Loading…</p>;

  if (selected) {
    return (
      <MemberDetail
        member={selected}
        appointments={appointments.filter((a) => a.teamMemberId === selected.id)}
        tab={tab}
        setTab={setTab}
        onBack={() => setSelectedId(null)}
        onChanged={reload}
        onDeleted={() => { setSelectedId(null); reload(); }}
      />
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <button className="btn btn-primary" onClick={() => setShowAddForm(true)}>+ Add Team Member</button>
      </div>

      {showAddForm && (
        <AddMemberForm onClose={() => setShowAddForm(false)} onAdded={() => { setShowAddForm(false); reload(); }} />
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 18 }}>
        {team.map((m) => {
          const todayCount = appointments.filter((a) => a.teamMemberId === m.id && new Date(a.scheduledAt).toDateString() === new Date().toDateString()).length;
          return (
            <div key={m.id} className="card elev-sm" style={{ padding: 20, gap: 12 }}>
              <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                <div style={{ width: 52, height: 52, flex: "none", borderRadius: 100, background: colorForId(m.id), color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--font-heading)", fontWeight: 800, fontSize: 16 }}>
                  {initials(m.name)}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{m.name}</div>
                  <div className="text-muted" style={{ fontSize: 12 }}>{m.role || "Team member"}</div>
                </div>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <span className="tag tag-neutral">{todayCount} today</span>
                <span className={`tag ${m.status === "active" ? "tag-accent" : "tag-outline"}`}>{m.status === "active" ? "Active" : "Inactive"}</span>
              </div>
              {m.capabilities.length > 0 && (
                <div className="text-muted" style={{ fontSize: 12 }}>{m.capabilities.join(", ")}</div>
              )}
              <div className="hr" style={{ margin: "2px 0" }} />
              <button className="btn btn-secondary" style={{ fontSize: 12.5, padding: 7 }} onClick={() => { setSelectedId(m.id); setTab("overview"); }}>View</button>
            </div>
          );
        })}
        {team.length === 0 && (
          <div className="card elev-sm" style={{ padding: 36, textAlign: "center", gridColumn: "1 / -1" }}>
            <p style={{ fontWeight: 700 }}>No team members added</p>
            <p className="text-muted" style={{ fontSize: 12.5 }}>Add your first team member so calls can be assigned and appointments booked.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function AddMemberForm({ onClose, onAdded }: { onClose: () => void; onAdded: () => void }) {
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [capabilities, setCapabilities] = useState("");
  const [duration, setDuration] = useState(30);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function save() {
    if (!name.trim()) { setErr("Name is required."); return; }
    setSaving(true);
    setErr(null);
    const res = await fetch("/api/team", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name,
        role: role || null,
        capabilities: capabilities.split(",").map((c) => c.trim()).filter(Boolean),
        appointment_duration_mins: duration,
      }),
    });
    setSaving(false);
    const data = await res.json();
    if (!res.ok || data.error) { setErr(data.error ?? "Failed to add"); return; }
    onAdded();
  }

  return (
    <div className="card elev-sm" style={{ padding: 20, gap: 12 }}>
      <div className="card-title">Add Team Member</div>
      <div className="field"><label>Name</label><input className="input" value={name} onChange={(e) => setName(e.target.value)} /></div>
      <div className="field"><label>Role / title</label><input className="input" placeholder="e.g. Dentist, Sales Rep" value={role} onChange={(e) => setRole(e.target.value)} /></div>
      <div className="field"><label>Capabilities (comma-separated)</label><input className="input" placeholder="e.g. cleanings, root canals" value={capabilities} onChange={(e) => setCapabilities(e.target.value)} /></div>
      <div className="field"><label>Default appointment length (minutes)</label><input type="number" className="input" value={duration} onChange={(e) => setDuration(Number(e.target.value) || 30)} /></div>
      {err && <p style={{ color: "var(--color-accent-700)", fontSize: 13 }}>{err}</p>}
      <div style={{ display: "flex", gap: 8 }}>
        <button className="btn btn-primary" disabled={saving} onClick={save}>{saving ? "Adding…" : "Add"}</button>
        <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}

function MemberDetail({
  member, appointments, tab, setTab, onBack, onChanged, onDeleted,
}: {
  member: TeamMember;
  appointments: Appointment[];
  tab: Tab;
  setTab: (t: Tab) => void;
  onBack: () => void;
  onChanged: () => void;
  onDeleted: () => void;
}) {
  const todayCount = appointments.filter((a) => new Date(a.scheduledAt).toDateString() === new Date().toDateString()).length;
  const weekCount = useMemo(() => {
    const now = new Date();
    const start = new Date(now); start.setDate(now.getDate() - now.getDay());
    return appointments.filter((a) => new Date(a.scheduledAt) >= start).length;
  }, [appointments]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <button className="btn btn-ghost" style={{ alignSelf: "flex-start" }} onClick={onBack}>← All Team Members</button>

      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <div style={{ width: 64, height: 64, borderRadius: 100, background: colorForId(member.id), color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--font-heading)", fontWeight: 800, fontSize: 20 }}>
          {initials(member.name)}
        </div>
        <div>
          <h2 style={{ margin: 0, fontSize: 24 }}>{member.name}</h2>
          <div className="text-muted" style={{ fontSize: 13 }}>{member.role || "Team member"}</div>
        </div>
        <div style={{ flex: 1 }} />
        <span className={`tag ${member.status === "active" ? "tag-accent" : "tag-outline"}`}>{member.status === "active" ? "Active" : "Inactive"}</span>
      </div>

      <div style={{ display: "flex", gap: 2, borderBottom: "2px solid var(--color-divider)" }}>
        {(["overview", "schedule", "availability"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            style={{ padding: "10px 16px", border: "none", background: "transparent", fontFamily: "var(--font-heading)", fontWeight: 800, fontSize: 13.5, cursor: "pointer", color: tab === t ? "var(--color-accent-700)" : "var(--color-text)", borderBottom: `2px solid ${tab === t ? "var(--color-accent)" : "transparent"}`, marginBottom: -2 }}
          >
            {t === "overview" ? "Overview" : t === "schedule" ? "Weekly Schedule" : "Availability"}
          </button>
        ))}
      </div>

      {tab === "overview" && <OverviewTab member={member} todayCount={todayCount} weekCount={weekCount} onChanged={onChanged} onDeleted={onDeleted} />}
      {tab === "schedule" && <ScheduleTab member={member} onChanged={onChanged} />}
      {tab === "availability" && <AvailabilityTab member={member} />}
    </div>
  );
}

function OverviewTab({ member, todayCount, weekCount, onChanged, onDeleted }: { member: TeamMember; todayCount: number; weekCount: number; onChanged: () => void; onDeleted: () => void }) {
  const [name, setName] = useState(member.name);
  const [role, setRole] = useState(member.role ?? "");
  const [capabilities, setCapabilities] = useState(member.capabilities.join(", "));
  const [remarks, setRemarks] = useState(member.remarks ?? "");
  const [status, setStatus] = useState(member.status);
  const [duration, setDuration] = useState(member.appointmentDurationMins);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function save() {
    setSaving(true);
    setErr(null);
    const res = await fetch(`/api/team/${member.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name, role: role || null,
        capabilities: capabilities.split(",").map((c) => c.trim()).filter(Boolean),
        remarks: remarks || null, status, appointment_duration_mins: duration,
      }),
    });
    setSaving(false);
    const data = await res.json();
    if (!res.ok || data.error) { setErr(data.error ?? "Failed to save"); return; }
    onChanged();
  }

  async function del() {
    if (!confirm(`Remove ${member.name} from the team?`)) return;
    const res = await fetch(`/api/team/${member.id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok || data.error) { setErr(data.error ?? "Failed to delete — check for existing appointments."); return; }
    onDeleted();
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16 }}>
        <div className="card elev-sm" style={{ padding: 18 }}><div className="card-kicker">Today</div><div style={{ fontFamily: "var(--font-heading)", fontWeight: 800, fontSize: 26 }}>{todayCount}</div><div className="text-muted" style={{ fontSize: 12 }}>appointments</div></div>
        <div className="card elev-sm" style={{ padding: 18 }}><div className="card-kicker">This Week</div><div style={{ fontFamily: "var(--font-heading)", fontWeight: 800, fontSize: 26 }}>{weekCount}</div><div className="text-muted" style={{ fontSize: 12 }}>total appointments</div></div>
        <div className="card elev-sm" style={{ padding: 18 }}><div className="card-kicker">Appointment Length</div><div style={{ fontFamily: "var(--font-heading)", fontWeight: 800, fontSize: 26 }}>{member.appointmentDurationMins}m</div><div className="text-muted" style={{ fontSize: 12 }}>default duration</div></div>
      </div>

      <div className="card elev-sm" style={{ padding: 20, display: "flex", flexDirection: "column", gap: 12 }}>
        <div className="card-kicker">Edit details</div>
        <div className="field"><label>Name</label><input className="input" value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div className="field"><label>Role / title</label><input className="input" value={role} onChange={(e) => setRole(e.target.value)} /></div>
        <div className="field"><label>Capabilities (comma-separated)</label><input className="input" value={capabilities} onChange={(e) => setCapabilities(e.target.value)} /></div>
        <div className="field"><label>Remarks</label><textarea className="input" rows={3} value={remarks} onChange={(e) => setRemarks(e.target.value)} /></div>
        <div className="field">
          <label>Default appointment length (minutes)</label>
          <input type="number" className="input" value={duration} onChange={(e) => setDuration(Number(e.target.value) || 30)} />
        </div>
        <div className="field">
          <label>Status</label>
          <select className="input" value={status} onChange={(e) => setStatus(e.target.value as "active" | "inactive")}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
        {err && <p style={{ color: "var(--color-accent-700)", fontSize: 13 }}>{err}</p>}
        <div style={{ display: "flex", gap: 8, justifyContent: "space-between" }}>
          <button className="btn btn-primary" disabled={saving} onClick={save}>{saving ? "Saving…" : "Save Changes"}</button>
          <button className="btn btn-secondary" style={{ color: "var(--color-accent-700)" }} onClick={del}>Remove from team</button>
        </div>
      </div>
    </div>
  );
}

function ScheduleTab({ member, onChanged }: { member: TeamMember; onChanged: () => void }) {
  const [hours, setHours] = useState<WeeklyHours>(() => ({ ...emptySchedule(), ...member.weeklyHours }));
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  function addBlock(day: string) {
    setHours((h) => ({ ...h, [day]: [...(h[day] ?? []), ["09:00", "17:00"]] }));
  }
  function removeBlock(day: string, idx: number) {
    setHours((h) => ({ ...h, [day]: h[day].filter((_, i) => i !== idx) }));
  }
  function updateBlock(day: string, idx: number, which: 0 | 1, value: string) {
    setHours((h) => ({ ...h, [day]: h[day].map((b, i) => (i === idx ? (which === 0 ? [value, b[1]] : [b[0], value]) as [string, string] : b)) }));
  }

  async function save() {
    setSaving(true);
    setErr(null);
    const res = await fetch(`/api/team/${member.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ weekly_hours: hours }),
    });
    setSaving(false);
    const data = await res.json();
    if (!res.ok || data.error) { setErr(data.error ?? "Failed to save"); return; }
    onChanged();
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14 }}>
        {WEEKDAYS.map((day) => (
          <div key={day} className="card elev-sm" style={{ padding: 16, gap: 8 }}>
            <div style={{ fontWeight: 700, fontSize: 13.5, textTransform: "capitalize" }}>{day}</div>
            {(hours[day] ?? []).length === 0 && <div className="text-muted" style={{ fontSize: 12 }}>Not scheduled</div>}
            {(hours[day] ?? []).map((block, idx) => (
              <div key={idx} style={{ display: "flex", gap: 4, alignItems: "center" }}>
                <input type="time" className="input" style={{ fontSize: 12, padding: 4 }} value={block[0]} onChange={(e) => updateBlock(day, idx, 0, e.target.value)} />
                <span style={{ fontSize: 11 }}>–</span>
                <input type="time" className="input" style={{ fontSize: 12, padding: 4 }} value={block[1]} onChange={(e) => updateBlock(day, idx, 1, e.target.value)} />
                <button className="btn btn-ghost" style={{ padding: "2px 6px", fontSize: 12 }} onClick={() => removeBlock(day, idx)}>×</button>
              </div>
            ))}
            <button className="btn btn-secondary" style={{ fontSize: 11.5, padding: "4px 8px" }} onClick={() => addBlock(day)}>+ Add block</button>
          </div>
        ))}
      </div>
      {err && <p style={{ color: "var(--color-accent-700)", fontSize: 13 }}>{err}</p>}
      <div><button className="btn btn-primary" disabled={saving} onClick={save}>{saving ? "Saving…" : "Save Schedule"}</button></div>
    </div>
  );
}

function AvailabilityTab({ member }: { member: TeamMember }) {
  const [overrides, setOverrides] = useState<Override[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  function reload() {
    fetch(`/api/team/${member.id}/overrides`)
      .then((r) => r.json())
      .then((d) => { if (d.error) throw new Error(d.error); setOverrides(d.overrides ?? []); })
      .catch((e) => setError(e.message));
  }
  useEffect(reload, [member.id]);

  async function remove(overrideId: string) {
    await fetch(`/api/team/${member.id}/overrides/${overrideId}`, { method: "DELETE" });
    reload();
  }

  if (error) return <p style={{ color: "var(--color-accent-700)" }}>{error}</p>;
  if (!overrides) return <p className="text-muted">Loading…</p>;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <button className="btn btn-primary" onClick={() => setShowForm((s) => !s)}>+ Add Override</button>
      </div>
      {showForm && <OverrideForm member={member} onClose={() => setShowForm(false)} onAdded={() => { setShowForm(false); reload(); }} />}
      {overrides.length === 0 && <p className="text-muted" style={{ fontSize: 13 }}>No time off or blocked periods.</p>}
      {overrides.map((o) => (
        <div key={o.id} className="card elev-sm" style={{ padding: 16, flexDirection: "row", alignItems: "center", gap: 14 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <span className="tag tag-outline">{o.kind.replace(/_/g, " ")}</span>
              <span style={{ fontWeight: 700, fontSize: 13.5 }}>
                {new Date(o.startsAt).toLocaleString()}{o.endsAt ? ` – ${new Date(o.endsAt).toLocaleString()}` : ""}
              </span>
            </div>
            {o.note && <div className="text-muted" style={{ fontSize: 12, marginTop: 2 }}>{o.note}</div>}
          </div>
          <button className="btn btn-secondary" style={{ padding: 6 }} onClick={() => remove(o.id)} aria-label="Delete">×</button>
        </div>
      ))}
    </div>
  );
}

function OverrideForm({ member, onClose, onAdded }: { member: TeamMember; onClose: () => void; onAdded: () => void }) {
  const [kind, setKind] = useState<Override["kind"]>("day_off");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [note, setNote] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save() {
    if (!startsAt) { setErr("Start date/time is required."); return; }
    setSaving(true);
    setErr(null);
    const res = await fetch(`/api/team/${member.id}/overrides`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind, starts_at: new Date(startsAt).toISOString(), ends_at: endsAt ? new Date(endsAt).toISOString() : null, note: note || null }),
    });
    setSaving(false);
    const data = await res.json();
    if (!res.ok || data.error) { setErr(data.error ?? "Failed to add"); return; }
    onAdded();
  }

  return (
    <div className="card elev-sm" style={{ padding: 18, gap: 10 }}>
      <div className="field">
        <label>Type</label>
        <select className="input" value={kind} onChange={(e) => setKind(e.target.value as Override["kind"])}>
          <option value="day_off">Day off</option>
          <option value="date_range">Date range (e.g. vacation)</option>
          <option value="time_block">Specific time block</option>
          <option value="recurring">Recurring block</option>
        </select>
      </div>
      <div className="field"><label>Starts</label><input type="datetime-local" className="input" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} /></div>
      <div className="field"><label>Ends (optional)</label><input type="datetime-local" className="input" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} /></div>
      <div className="field"><label>Note</label><input className="input" value={note} onChange={(e) => setNote(e.target.value)} /></div>
      {err && <p style={{ color: "var(--color-accent-700)", fontSize: 13 }}>{err}</p>}
      <div style={{ display: "flex", gap: 8 }}>
        <button className="btn btn-primary" disabled={saving} onClick={save}>{saving ? "Adding…" : "Add"}</button>
        <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}
