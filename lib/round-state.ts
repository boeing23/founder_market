import type { RoundStatus } from "./constants";

/** Rounds close lazily: an OPEN round past closesAt is treated as CLOSED. */
export function effectiveStatus(round: { status: string; closesAt: Date | null }, now = new Date()): RoundStatus {
  if (round.status === "OPEN" && round.closesAt && round.closesAt.getTime() <= now.getTime()) return "CLOSED";
  return round.status as RoundStatus;
}
