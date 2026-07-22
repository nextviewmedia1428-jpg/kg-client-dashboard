/**
 * Timezone helpers. Per explicit product decision: the caller and the business always
 * share the same timezone (the one set by the admin during onboarding) — the *viewer's*
 * browser timezone is never used for "is this today" / hour bucketing / calendar placement.
 *
 * `toBusinessLocal` re-projects a UTC instant onto the business's timezone wall-clock, then
 * builds a plain local Date from those numbers. Every native getter (getHours, getDate,
 * getDay, toLocaleTimeString with no explicit timeZone, ...) then reads back exactly the
 * business's local time, as if it were the runtime's own timezone — this lets existing
 * `new Date(iso)`-based code keep working by just swapping the constructor call.
 */
export function toBusinessLocal(iso: string | null | undefined, tz: string): Date | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (isNaN(d.getTime())) return null;
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz || "UTC",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "0";
  return new Date(
    Number(get("year")),
    Number(get("month")) - 1,
    Number(get("day")),
    Number(get("hour")) % 24,
    Number(get("minute")),
    Number(get("second"))
  );
}

export function businessNow(tz: string): Date {
  return toBusinessLocal(new Date().toISOString(), tz)!;
}

export function isSameBusinessDay(iso: string | null | undefined, tz: string, reference?: Date): boolean {
  const d = toBusinessLocal(iso, tz);
  if (!d) return false;
  const ref = reference ?? businessNow(tz);
  return d.getFullYear() === ref.getFullYear() && d.getMonth() === ref.getMonth() && d.getDate() === ref.getDate();
}
