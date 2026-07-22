"use client";

import { useEffect, useMemo, useState } from "react";
import { Appointment, TeamMember, colorForId } from "@/lib/types";
import { toBusinessLocal, businessNow } from "@/lib/tz";

const START_HOUR = 8;
const END_HOUR = 19; // exclusive
const HOUR_PX = 56;

function startOfWeek(d: Date): Date {
  const copy = new Date(d);
  const day = copy.getDay(); // 0 = Sunday
  const diff = day === 0 ? -6 : 1 - day; // week starts Monday
  copy.setDate(copy.getDate() + diff);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function fmtDay(d: Date) {
  return d.toLocaleDateString(undefined, { weekday: "short" }).toUpperCase();
}

export default function CalendarPage() {
  const [appointments, setAppointments] = useState<Appointment[] | null>(null);
  const [team, setTeam] = useState<TeamMember[] | null>(null);
  const [tz, setTz] = useState("UTC");
  const [error, setError] = useState<string | null>(null);
  const [weekOffset, setWeekOffset] = useState(0);

  useEffect(() => {
    Promise.all([
      fetch("/api/appointments").then((r) => r.json()),
      fetch("/api/team").then((r) => r.json()),
      fetch("/api/business").then((r) => r.json()),
    ])
      .then(([a, t, b]) => {
        if (a.error) throw new Error(a.error);
        setAppointments(a.appointments ?? []);
        setTeam(t.teamMembers ?? []);
        if (b.timezone) setTz(b.timezone);
      })
      .catch((e) => setError(e.message));
  }, []);

  // "Today" here means today in the business's own timezone, not the viewer's — the
  // caller and the business are assumed to share a timezone, so that's the one that
  // matters for deciding which week is "this week" and which day cell is highlighted.
  const nowInTz = useMemo(() => businessNow(tz), [tz]);

  const weekStart = useMemo(() => {
    const base = startOfWeek(nowInTz);
    base.setDate(base.getDate() + weekOffset * 7);
    return base;
  }, [nowInTz, weekOffset]);

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + i);
    return d;
  }), [weekStart]);

  const hours = useMemo(() => {
    const arr: string[] = [];
    for (let h = START_HOUR; h < END_HOUR; h++) {
      arr.push(h === 12 ? "12 PM" : h > 12 ? `${h - 12} PM` : `${h} AM`);
    }
    return arr;
  }, []);

  if (error) return <p style={{ color: "var(--color-accent-700)" }}>{error}</p>;
  if (!appointments || !team) return <p className="text-muted">Loading…</p>;

  const activeTeam = team.filter((m) => m.status === "active");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button className="btn btn-secondary" style={{ fontSize: 13 }} onClick={() => setWeekOffset(0)}>Today</button>
          <button className="btn btn-secondary" style={{ fontSize: 13 }} onClick={() => setWeekOffset((w) => w - 1)}>◀</button>
          <button className="btn btn-secondary" style={{ fontSize: 13 }} onClick={() => setWeekOffset((w) => w + 1)}>▶</button>
          <div style={{ fontWeight: 700, fontSize: 15, marginLeft: 6 }}>
            {weekStart.toLocaleDateString(undefined, { month: "short", day: "numeric" })} – {days[6].toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
          </div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 16, fontSize: 12 }}>
          {activeTeam.map((m) => (
            <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ width: 9, height: 9, background: colorForId(m.id), display: "inline-block" }} />{m.name}
            </div>
          ))}
        </div>
      </div>

      <div className="card elev-sm" style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ display: "grid", gridTemplateColumns: `64px repeat(7, 1fr)` }}>
          <div style={{ borderBottom: "2px solid var(--color-divider)" }} />
          {days.map((d, i) => {
            const isToday = d.toDateString() === nowInTz.toDateString();
            return (
              <div key={i} style={{ textAlign: "center", padding: "12px 0", borderBottom: "2px solid var(--color-divider)", borderLeft: "1px solid var(--color-divider)", background: isToday ? "var(--color-accent-100)" : "transparent" }}>
                <div style={{ fontSize: 11, opacity: 0.6, textTransform: "uppercase", letterSpacing: "0.05em" }}>{fmtDay(d)}</div>
                <div style={{ fontFamily: "var(--font-heading)", fontWeight: 800, fontSize: 17 }}>{d.getDate()}</div>
              </div>
            );
          })}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: `64px repeat(7, 1fr)`, position: "relative" }}>
          <div>
            {hours.map((h) => (
              <div key={h} style={{ height: HOUR_PX, fontSize: 11, opacity: 0.55, textAlign: "right", paddingRight: 8, boxSizing: "border-box", borderTop: "1px solid var(--color-divider)", transform: "translateY(-6px)" }}>{h}</div>
            ))}
          </div>
          {days.map((d, i) => {
            const dayAppts = appointments
              .map((a) => ({ a, local: toBusinessLocal(a.scheduledAt, tz) }))
              .filter((x): x is { a: Appointment; local: Date } => x.local !== null && x.local.toDateString() === d.toDateString());
            const isToday = d.toDateString() === nowInTz.toDateString();
            return (
              <div key={i} style={{ position: "relative", borderLeft: "1px solid var(--color-divider)", background: isToday ? "color-mix(in srgb, var(--color-accent-100) 45%, transparent)" : "transparent" }}>
                {hours.map((h) => <div key={h} style={{ height: HOUR_PX, borderTop: "1px solid var(--color-divider)" }} />)}
                {dayAppts.map(({ a, local }) => {
                  const startHour = local.getHours() + local.getMinutes() / 60;
                  if (startHour < START_HOUR || startHour >= END_HOUR) return null;
                  const top = (startHour - START_HOUR) * HOUR_PX;
                  const height = Math.max((a.durationMins / 60) * HOUR_PX - 4, 28);
                  const timeLabel = local.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
                  return (
                    <div key={a.id} className="chart-tip" data-tip={`${a.teamMemberName} — ${timeLabel}`} style={{ position: "absolute", left: 4, right: 4, top, height, background: colorForId(a.teamMemberId), color: "#fff", padding: "5px 7px", fontSize: 11, lineHeight: 1.3, overflow: "hidden" }}>
                      <div style={{ fontWeight: 700 }}>{a.customerName || "Booked"}</div>
                      <div style={{ opacity: 0.85 }}>{a.teamMemberName} · {timeLabel}</div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
