export interface Call {
  id: string;
  businessId: string;
  businessName?: string;
  callerName: string | null;
  fromNumber: string | null;
  retellCallId: string | null;
  startedAt: string | null;
  durationSecs: number | null;
  outcome: string | null;
  transferred: boolean;
  sentiment: string | null;
  status: string | null;
  hasRecording: boolean;
}

export interface CallDetail extends Call {
  transcript: { role: string; content: string }[] | null;
  summary: string | null;
  reason: string | null;
}

export type WeeklyHours = Record<string, [string, string][]>;

export interface TeamMember {
  id: string;
  businessId: string;
  name: string;
  role: string | null;
  capabilities: string[];
  remarks: string | null;
  status: "active" | "inactive";
  weeklyHours: WeeklyHours;
  appointmentDurationMins: number;
}

export interface Override {
  id: string;
  teamMemberId: string;
  kind: "day_off" | "date_range" | "time_block" | "recurring";
  startsAt: string;
  endsAt: string | null;
  note: string | null;
}

export interface Appointment {
  id: string;
  businessId: string;
  teamMemberId: string;
  teamMemberName: string;
  retellCallId: string | null;
  customerName: string | null;
  requestedCapability: string | null;
  scheduledAt: string;
  durationMins: number;
  status: "booked" | "completed" | "cancelled" | "no_show";
}

export const WEEKDAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"] as const;

export function outcomeTagClass(outcome: string | null): string {
  if (!outcome) return "tag-outline";
  const o = outcome.toLowerCase();
  if (o.includes("book")) return "tag-accent";
  if (o.includes("follow") || o.includes("transfer")) return "tag-neutral";
  if (o.includes("miss")) return "tag-outline";
  return "tag-outline";
}

export function formatDuration(secs: number | null): string {
  if (secs == null) return "—";
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}m ${s.toString().padStart(2, "0")}s`;
}

/** Deterministic color per id, so the same team member always renders the same color. */
export function colorForId(id: string): string {
  const palette = [
    "var(--color-accent-600)",
    "var(--color-neutral-800)",
    "var(--color-accent-800)",
    "var(--color-neutral-600)",
    "var(--color-accent-500)",
    "var(--color-neutral-700)",
  ];
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return palette[hash % palette.length];
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}
