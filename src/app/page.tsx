"use client";

import { useEffect, useMemo, useState } from "react";
import CallDrawer, { useCallDrawer } from "@/components/CallDrawer";
import { Call, TeamMember, Appointment, outcomeTagClass, formatDuration, colorForId, initials } from "@/lib/types";
import { toBusinessLocal, isSameBusinessDay } from "@/lib/tz";

const ACTIVE_APPOINTMENT_STATUSES = new Set(["booked", "completed"]);

export default function DashboardPage() {
  const [calls, setCalls] = useState<Call[] | null>(null);
  const [team, setTeam] = useState<TeamMember[] | null>(null);
  const [appointments, setAppointments] = useState<Appointment[] | null>(null);
  const [tz, setTz] = useState("UTC");
  const [error, setError] = useState<string | null>(null);
  const drawer = useCallDrawer();

  useEffect(() => {
    Promise.all([
      fetch("/api/calls").then((r) => r.json()),
      fetch("/api/team").then((r) => r.json()),
      fetch("/api/appointments").then((r) => r.json()),
      fetch("/api/business").then((r) => r.json()),
    ])
      .then(([c, t, a, b]) => {
        if (c.error) throw new Error(c.error);
        setCalls(c.calls);
        setTeam(t.teamMembers ?? []);
        setAppointments(a.appointments ?? []);
        if (b.timezone) setTz(b.timezone);
      })
      .catch((e) => setError(e.message));
  }, []);

  const stats = useMemo(() => {
    if (!calls) return null;
    const todaysCalls = calls.filter((c) => isSameBusinessDay(c.startedAt, tz));
    const transferred = todaysCalls.filter((c) => c.transferred).length;

    const activeAppointmentsToday = (appointments ?? []).filter(
      (a) => isSameBusinessDay(a.scheduledAt, tz) && ACTIVE_APPOINTMENT_STATUSES.has(a.status)
    ).length;

    // A call "converted" when it produced a real appointment — matched via the appointment's
    // retell_call_id, not by guessing at Retell's free-text outcome label (which is
    // operator-configured and not a fixed enum, e.g. "Appointment Scheduled" vs "Booked").
    const bookedCallIds = new Set((appointments ?? []).map((a) => a.retellCallId).filter(Boolean));
    const bookedToday = todaysCalls.filter((c) => c.retellCallId && bookedCallIds.has(c.retellCallId)).length;
    const conversionRate = todaysCalls.length ? Math.round((bookedToday / todaysCalls.length) * 100) : 0;

    const avgDurationSecs = todaysCalls.length
      ? Math.round(todaysCalls.reduce((sum, c) => sum + (c.durationSecs ?? 0), 0) / todaysCalls.length)
      : 0;

    const byHour = new Array(24).fill(0);
    todaysCalls.forEach((c) => {
      const local = toBusinessLocal(c.startedAt, tz);
      if (local) byHour[local.getHours()]++;
    });

    return {
      callsToday: todaysCalls.length,
      appointmentsToday: activeAppointmentsToday,
      transferred,
      conversionRate,
      avgDuration: formatDuration(avgDurationSecs),
      byHour,
    };
  }, [calls, appointments, tz]);

  const teamUtilization = useMemo(() => {
    if (!team || !appointments) return [];
    const counts = new Map<string, number>();
    appointments.forEach((a) => counts.set(a.teamMemberId, (counts.get(a.teamMemberId) ?? 0) + 1));
    const max = Math.max(1, ...Array.from(counts.values()));
    return team
      .filter((m) => m.status === "active")
      .map((m) => ({ member: m, count: counts.get(m.id) ?? 0, pct: Math.round(((counts.get(m.id) ?? 0) / max) * 100) }))
      .sort((a, b) => b.count - a.count);
  }, [team, appointments]);

  if (error) return <p style={{ color: "var(--color-accent-700)" }}>{error}</p>;
  if (!calls || !stats) return <p className="text-muted">Loading…</p>;

  const recentCalls = [...calls]
    .sort((a, b) => (b.startedAt ?? "").localeCompare(a.startedAt ?? ""))
    .slice(0, 20);

  const maxHour = Math.max(1, ...stats.byHour);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <div className="kpi-grid">
        <div className="card elev-sm" style={{ padding: 18, gap: 8 }}>
          <div className="text-muted" style={{ fontSize: 12 }}>Calls Today</div>
          <div style={{ fontFamily: "var(--font-heading)", fontWeight: 800, fontSize: 26 }}>{stats.callsToday}</div>
        </div>
        <div className="card elev-sm" style={{ padding: 18, gap: 8 }}>
          <div className="text-muted" style={{ fontSize: 12 }}>Appointments Today</div>
          <div style={{ fontFamily: "var(--font-heading)", fontWeight: 800, fontSize: 26 }}>{stats.appointmentsToday}</div>
        </div>
        <div className="card elev-sm" style={{ padding: 18, gap: 8 }}>
          <div className="text-muted" style={{ fontSize: 12 }}>Calls Transferred</div>
          <div style={{ fontFamily: "var(--font-heading)", fontWeight: 800, fontSize: 26 }}>{stats.transferred}</div>
        </div>
        <div className="card elev-sm" style={{ padding: 18, gap: 8 }}>
          <div className="text-muted" style={{ fontSize: 12 }}>Conversion Rate</div>
          <div style={{ fontFamily: "var(--font-heading)", fontWeight: 800, fontSize: 26 }}>{stats.conversionRate}%</div>
        </div>
        <div className="card elev-sm" style={{ padding: 18, gap: 8 }}>
          <div className="text-muted" style={{ fontSize: 12 }}>Avg Call Duration</div>
          <div style={{ fontFamily: "var(--font-heading)", fontWeight: 800, fontSize: 26 }}>{stats.avgDuration}</div>
        </div>
      </div>

      <div className="card elev-sm" style={{ padding: 22 }}>
        <div className="card-title" style={{ marginBottom: 12 }}>Call Activity Today</div>
        <div className="bar-chart" style={{ height: 120 }}>
          {stats.byHour.map((v, h) => (
            <div
              key={h}
              className="chart-tip"
              data-tip={`${h}:00 — ${v} call${v === 1 ? "" : "s"}`}
              style={{ height: `${Math.max((v / maxHour) * 100, 3)}%` }}
            />
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "var(--color-text-3, #77778A)", paddingTop: 6 }}>
          <span>12 AM</span><span>6 AM</span><span>12 PM</span><span>6 PM</span><span>11 PM</span>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        <div className="card elev-sm" style={{ padding: 22 }}>
          <div className="card-title" style={{ marginBottom: 12 }}>Team Utilization</div>
          {teamUtilization.length === 0 && <p className="text-muted" style={{ fontSize: 13 }}>No team members added yet.</p>}
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {teamUtilization.map(({ member, count, pct }) => (
              <div key={member.id} style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <div style={{ width: 34, height: 34, flex: "none", borderRadius: 100, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--font-heading)", fontWeight: 800, fontSize: 12, background: colorForId(member.id) }}>
                  {initials(member.name)}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 700 }}>
                    <span>{member.name}</span><span className="text-muted">{count} appt{count === 1 ? "" : "s"}</span>
                  </div>
                  <div style={{ fontSize: 11, opacity: 0.6, marginBottom: 6 }}>{member.role || "Team member"}</div>
                  <div style={{ height: 6, background: "var(--color-neutral-200)" }}><div style={{ height: "100%", background: colorForId(member.id), width: `${pct}%` }} /></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card elev-sm" style={{ padding: 22, maxHeight: 420, overflowY: "auto" }}>
          <div className="card-title" style={{ marginBottom: 12 }}>Recent Calls</div>
          {recentCalls.length === 0 && <p className="text-muted" style={{ fontSize: 13 }}>No calls yet.</p>}
          {recentCalls.map((c) => {
            const local = toBusinessLocal(c.startedAt, tz);
            return (
              <div key={c.id} onClick={() => drawer.open(c.id)} style={{ display: "flex", gap: 12, padding: "10px 0", borderBottom: "1px solid var(--color-divider)", cursor: "pointer" }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 700 }}>{c.callerName || c.fromNumber || "Unknown"}</div>
                    {c.outcome && <span className={`tag ${outcomeTagClass(c.outcome)}`}>{c.outcome}</span>}
                  </div>
                  <div style={{ fontSize: 12, opacity: 0.6 }}>
                    {local ? local.toLocaleString() : "—"} · {formatDuration(c.durationSecs)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <CallDrawer openId={drawer.openId} onClose={drawer.close} tz={tz} />
    </div>
  );
}
