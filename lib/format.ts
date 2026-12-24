/** $500k, $1.25M, $8M */
export function money(n: number | null | undefined): string {
  if (n == null) return "—";
  const abs = Math.abs(n);
  const trim = (x: number) => x.toFixed(2).replace(/\.?0+$/, "");
  if (abs >= 1_000_000_000) return `$${trim(n / 1_000_000_000)}B`;
  if (abs >= 1_000_000) return `$${trim(n / 1_000_000)}M`;
  if (abs >= 1_000) return `$${trim(n / 1_000)}k`;
  return `$${n}`;
}

export function timeLeft(closesAt: Date | string | null | undefined, now = Date.now()): { value: string; unit: string; text: string } {
  if (!closesAt) return { value: "—", unit: "", text: "Not open" };
  const ms = new Date(closesAt).getTime() - now;
  if (ms <= 0) return { value: "0", unit: "days left", text: "Closed" };
  const hours = ms / 3_600_000;
  if (hours < 48) {
    const h = Math.max(1, Math.floor(hours));
    return { value: String(h), unit: h === 1 ? "hour left" : "hours left", text: `${h} ${h === 1 ? "hour" : "hours"} left` };
  }
  const d = Math.floor(hours / 24);
  return { value: String(d), unit: "days left", text: `${d} days left` };
}

export function ago(d: Date | string): string {
  const s = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");

export function metricValue(value: number, unit?: string | null): string {
  if (unit === "$") return money(value);
  if (unit === "%") return `${value}%`;
  return value >= 10_000 ? `${(value / 1000).toFixed(1).replace(/\.0$/, "")}k` : value.toLocaleString("en-US");
}
