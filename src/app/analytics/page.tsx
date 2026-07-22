"use client";

import { useEffect, useMemo, useState } from "react";
import { Call, TeamMember, Appointment, colorForId } from "@/lib/types";
import { toBusinessLocal, businessNow } from "@/lib/tz";

function Bars({ values, labels, tips, color }: { values: number[]; labels: string[]; tips?: string[]; color: string }) {
  const max = Math.max(1, ...values);
  return (
    <div>
      <div className="bar-chart" style={{ height: 160 }}>
        {values.map((v, i) => (
          <div key={i} className="chart-tip" data-tip={tips ? tips[i] : `${v}`} style={{ height: `${Math.max((v / max) * 100, 2)}%`, background: color }} />
        ))}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, opacity: 0.6, paddingTop: 6 }}>
        {labels.map((l, i) => <span key={i}>{l}</span>)}
      </div>
    </div>
  );
}

export default function AnalyticsPage() {
  const [calls, setCalls] = useState<Call[] | null>(null);
  const [team, setTeam] = useState<TeamMember[] | null>(null);
  const [appointments, setAppointments] = useState<Appointment[] | null>(null);
  const [tz, setTz] = useState("UTC");
  const [error, setError] = useState<string | null>(null);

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

  const analytics = useMemo(() => {
    if (!calls || !appointments) return null;
    const nowInTz = businessNow(tz);
    const bookedCallIds = new Set(appointments.map((a) => a.retellCallId).filter(Boolean));

    const last7 = Array.from({ length: 7 }, (_, i) => 6 - i);
    const dailyTargets = last7.map((daysAgo) => {
      const target = new Date(nowInTz); target.setDate(target.getDate() - daysAgo);
      return target;
    });
    const dailyLabels = dailyTargets.map((d) => d.toLocaleDateString(undefined, { weekday: "short" }));
    const dailyCallsByTarget = dailyTargets.map((target) =>
      calls.filter((c) => { const d = toBusinessLocal(c.startedAt, tz); return d && d.toDateString() === target.toDateString(); })
    );
    const dailyCalls = dailyCallsByTarget.map((dayCalls) => dayCalls.length);
    const dailyTips = dailyCallsByTarget.map((dayCalls, i) => `${dailyLabels[i]}: ${dayCalls.length} call${dayCalls.length === 1 ? "" : "s"}`);

    const last6Weeks = Array.from({ length: 6 }, (_, i) => 5 - i);
    const weeklyApptCounts = last6Weeks.map((weeksAgo) => {
      const start = new Date(nowInTz); start.setDate(start.getDate() - weeksAgo * 7 - start.getDay());
      const end = new Date(start); end.setDate(end.getDate() + 7);
      return appointments.filter((a) => { const d = toBusinessLocal(a.scheduledAt, tz); return d && d >= start && d < end; }).length;
    });
    const weeklyLabels = ["W1", "W2", "W3", "W4", "W5", "W6"];
    const weeklyTips = weeklyApptCounts.map((n, i) => `${weeklyLabels[i]}: ${n} appointment${n === 1 ? "" : "s"}`);

    const hourly = new Array(12).fill(0); // 2-hour buckets across the day, business-local
    calls.forEach((c) => {
      const local = toBusinessLocal(c.startedAt, tz);
      if (!local) return;
      hourly[Math.floor(local.getHours() / 2)]++;
    });
    const hourlyLabels = ["12AM", "", "8AM", "", "4PM", ""];
    const hourlyTips = hourly.map((n, i) => `${i * 2}:00–${i * 2 + 2}:00: ${n} call${n === 1 ? "" : "s"}`);

    const convTrend = dailyCallsByTarget.map((dayCalls) => {
      if (!dayCalls.length) return 0;
      const booked = dayCalls.filter((c) => c.retellCallId && bookedCallIds.has(c.retellCallId)).length;
      return Math.round((booked / dayCalls.length) * 100);
    });
    const convTips = convTrend.map((pct, i) => `${dailyLabels[i]}: ${pct}% conversion`);

    return { dailyCalls, dailyLabels, dailyTips, weeklyAppts: weeklyApptCounts, weeklyLabels, weeklyTips, hourly, hourlyLabels, hourlyTips, convTrend, convTips };
  }, [calls, appointments, tz]);

  const teamUtil = useMemo(() => {
    if (!team || !appointments) return [];
    const counts = new Map<string, number>();
    appointments.forEach((a) => counts.set(a.teamMemberId, (counts.get(a.teamMemberId) ?? 0) + 1));
    const max = Math.max(1, ...Array.from(counts.values()));
    return team.filter((m) => m.status === "active").map((m) => ({ member: m, pct: Math.round(((counts.get(m.id) ?? 0) / max) * 100), count: counts.get(m.id) ?? 0 }));
  }, [team, appointments]);

  if (error) return <p style={{ color: "var(--color-accent-700)" }}>{error}</p>;
  if (!calls || !analytics) return <p className="text-muted">Loading…</p>;

  const totalCalls = calls.length;
  const totalAppts = (appointments ?? []).length;
  const bookedCallIds = new Set((appointments ?? []).map((a) => a.retellCallId).filter(Boolean));
  const overallConversion = totalCalls
    ? Math.round((calls.filter((c) => c.retellCallId && bookedCallIds.has(c.retellCallId)).length / totalCalls) * 100)
    : 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <div className="kpi-grid">
        <div className="card elev-sm" style={{ padding: 16, gap: 6 }}><div className="text-muted" style={{ fontSize: 11.5 }}>Total Calls</div><div style={{ fontFamily: "var(--font-heading)", fontWeight: 800, fontSize: 23 }}>{totalCalls}</div></div>
        <div className="card elev-sm" style={{ padding: 16, gap: 6 }}><div className="text-muted" style={{ fontSize: 11.5 }}>Total Appointments</div><div style={{ fontFamily: "var(--font-heading)", fontWeight: 800, fontSize: 23 }}>{totalAppts}</div></div>
        <div className="card elev-sm" style={{ padding: 16, gap: 6 }}><div className="text-muted" style={{ fontSize: 11.5 }}>Conversion Rate</div><div style={{ fontFamily: "var(--font-heading)", fontWeight: 800, fontSize: 23 }}>{overallConversion}%</div></div>
        <div className="card elev-sm" style={{ padding: 16, gap: 6 }}><div className="text-muted" style={{ fontSize: 11.5 }}>Team Members</div><div style={{ fontFamily: "var(--font-heading)", fontWeight: 800, fontSize: 23 }}>{(team ?? []).filter((m) => m.status === "active").length}</div></div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
        <div className="card elev-sm" style={{ padding: 20 }}>
          <div className="card-title" style={{ marginBottom: 10 }}>Daily Calls (7 days)</div>
          <Bars values={analytics.dailyCalls} labels={analytics.dailyLabels} tips={analytics.dailyTips} color="var(--color-accent-600)" />
        </div>
        <div className="card elev-sm" style={{ padding: 20 }}>
          <div className="card-title" style={{ marginBottom: 10 }}>Weekly Appointments (6 weeks)</div>
          <Bars values={analytics.weeklyAppts} labels={analytics.weeklyLabels} tips={analytics.weeklyTips} color="var(--color-neutral-700)" />
        </div>
        <div className="card elev-sm" style={{ padding: 20 }}>
          <div className="card-title" style={{ marginBottom: 10 }}>Hourly Call Distribution</div>
          <Bars values={analytics.hourly} labels={analytics.hourlyLabels} tips={analytics.hourlyTips} color="var(--color-accent-500)" />
        </div>
        <div className="card elev-sm" style={{ padding: 20 }}>
          <div className="card-title" style={{ marginBottom: 14 }}>Team Utilization</div>
          {teamUtil.length === 0 && <p className="text-muted" style={{ fontSize: 13 }}>No team members yet.</p>}
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {teamUtil.map(({ member, pct, count }) => (
              <div key={member.id} className="chart-tip" data-tip={`${member.name}: ${count} appointment${count === 1 ? "" : "s"}`}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, fontWeight: 600, marginBottom: 5 }}><span>{member.name}</span><span>{count}</span></div>
                <div style={{ height: 8, background: "var(--color-neutral-200)" }}><div style={{ height: "100%", width: `${pct}%`, background: colorForId(member.id) }} /></div>
              </div>
            ))}
          </div>
        </div>
        <div className="card elev-sm" style={{ padding: 20 }}>
          <div className="card-title" style={{ marginBottom: 10 }}>Conversion Trend (7 days)</div>
          <Bars values={analytics.convTrend} labels={analytics.dailyLabels} tips={analytics.convTips} color="var(--color-neutral-800)" />
        </div>
      </div>
    </div>
  );
}
