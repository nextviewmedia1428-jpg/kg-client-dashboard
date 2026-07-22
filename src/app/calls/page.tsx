"use client";

import { useEffect, useMemo, useState } from "react";
import CallDrawer, { useCallDrawer } from "@/components/CallDrawer";
import { Call, outcomeTagClass, formatDuration } from "@/lib/types";
import { toBusinessLocal } from "@/lib/tz";

export default function CallsPage() {
  const [calls, setCalls] = useState<Call[] | null>(null);
  const [tz, setTz] = useState("UTC");
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [outcomeFilter, setOutcomeFilter] = useState("all");
  const drawer = useCallDrawer();

  useEffect(() => {
    Promise.all([
      fetch("/api/calls").then((r) => r.json()),
      fetch("/api/business").then((r) => r.json()),
    ])
      .then(([d, b]) => {
        if (d.error) throw new Error(d.error);
        setCalls(d.calls);
        if (b.timezone) setTz(b.timezone);
      })
      .catch((e) => setError(e.message));
  }, []);

  const outcomes = useMemo(() => {
    if (!calls) return [];
    return Array.from(new Set(calls.map((c) => c.outcome).filter(Boolean))) as string[];
  }, [calls]);

  const filtered = useMemo(() => {
    if (!calls) return [];
    return calls
      .filter((c) => outcomeFilter === "all" || c.outcome === outcomeFilter)
      .filter((c) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (c.callerName ?? "").toLowerCase().includes(q) || (c.fromNumber ?? "").toLowerCase().includes(q);
      })
      .sort((a, b) => (b.startedAt ?? "").localeCompare(a.startedAt ?? ""));
  }, [calls, search, outcomeFilter]);

  if (error) return <p style={{ color: "var(--color-accent-700)" }}>{error}</p>;
  if (!calls) return <p className="text-muted">Loading…</p>;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
        <select className="input" style={{ width: "auto" }} value={outcomeFilter} onChange={(e) => setOutcomeFilter(e.target.value)}>
          <option value="all">Outcome: All</option>
          {outcomes.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
        <div style={{ flex: 1 }} />
        <input className="input" style={{ maxWidth: 260 }} placeholder="Search calls" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <div className="card elev-sm" style={{ padding: 22 }}>
        <table className="table" style={{ width: "100%" }}>
          <thead>
            <tr><th>Time</th><th>Caller</th><th>Duration</th><th>Outcome</th><th>Transferred</th><th></th></tr>
          </thead>
          <tbody>
            {filtered.map((c) => (
              <tr key={c.id} style={{ cursor: "pointer" }} onClick={() => drawer.open(c.id)}>
                <td>{toBusinessLocal(c.startedAt, tz)?.toLocaleString() ?? "—"}</td>
                <td style={{ fontWeight: 600 }}>{c.callerName || c.fromNumber || "Unknown"}</td>
                <td>{formatDuration(c.durationSecs)}</td>
                <td>{c.outcome ? <span className={`tag ${outcomeTagClass(c.outcome)}`}>{c.outcome}</span> : "—"}</td>
                <td>{c.transferred ? "Yes" : "No"}</td>
                <td><button className="btn btn-ghost" style={{ fontSize: 12, padding: "4px 8px" }}>View</button></td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={6} className="text-muted" style={{ textAlign: "center", padding: 24 }}>No calls match.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <CallDrawer openId={drawer.openId} onClose={drawer.close} tz={tz} />
    </div>
  );
}
