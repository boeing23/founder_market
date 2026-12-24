"use client";

import { money } from "@/lib/format";

type Props = {
  curve: { cap: number; cumulative: number }[];
  target: number;
  floorCap: number;
  impliedCap: number | null;
  height?: number;
};

/**
 * Demand curve: x = cumulative $ demanded, y = valuation cap.
 * Where demand crosses the target is the clearing cap.
 */
export function DemandChart({ curve, target, floorCap, impliedCap, height = 240 }: Props) {
  if (!curve.length) {
    return (
      <div className="grid place-items-center rounded-xl border border-dashed border-line text-sm text-muted" style={{ height }}>
        No bids yet. The demand curve appears with the first bid.
      </div>
    );
  }

  const W = 640;
  const H = height;
  const pad = { l: 56, r: 16, t: 16, b: 34 };
  const total = curve[curve.length - 1]!.cumulative;
  const xMax = Math.max(total, target) * 1.12;
  const caps = curve.map((p) => p.cap);
  const yMin = Math.min(floorCap, ...caps) * 0.85;
  const yMax = Math.max(...caps) * 1.08;
  const x = (v: number) => pad.l + (v / xMax) * (W - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - (v - yMin) / (yMax - yMin)) * (H - pad.t - pad.b);

  // Step line from the highest cap down.
  let d = `M ${x(0)} ${y(curve[0]!.cap)}`;
  let prev = 0;
  for (const p of curve) {
    d += ` L ${x(prev)} ${y(p.cap)} L ${x(p.cumulative)} ${y(p.cap)}`;
    prev = p.cumulative;
  }
  const area = `${d} L ${x(prev)} ${y(yMin)} L ${x(0)} ${y(yMin)} Z`;
  const yTicks = [0, 1, 2, 3].map((i) => yMin + ((yMax - yMin) * i) / 3);
  const xTicks = [0, 1, 2, 3].map((i) => (xMax * i) / 3);

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Demand curve: ${money(total)} bid against a ${money(target)} target`}>
        {yTicks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="var(--line)" />
            <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">
              {money(Math.round(t / 100_000) * 100_000)}
            </text>
          </g>
        ))}
        {xTicks.map((t) => (
          <text key={t} x={x(t)} y={H - 12} textAnchor="middle" fontSize="11" fill="var(--muted)">
            {money(Math.round(t / 1000) * 1000)}
          </text>
        ))}

        <path d={area} fill="var(--bar)" opacity="0.12" />
        <path d={d} fill="none" stroke="var(--bar)" strokeWidth="2.5" strokeLinejoin="round" />

        {/* floor cap */}
        <line x1={pad.l} x2={W - pad.r} y1={y(floorCap)} y2={y(floorCap)} stroke="var(--muted)" strokeDasharray="2 4" />
        <text x={W - pad.r} y={y(floorCap) - 5} textAnchor="end" fontSize="11" fill="var(--muted)">
          Floor {money(floorCap)}
        </text>

        {/* target */}
        <line x1={x(target)} x2={x(target)} y1={pad.t} y2={H - pad.b} stroke="var(--ink)" strokeDasharray="4 4" />
        <text x={x(target) + 6} y={pad.t + 10} fontSize="11" fontWeight="600" fill="var(--ink)">
          Target {money(target)}
        </text>

        {impliedCap != null && (
          <>
            <line x1={pad.l} x2={x(Math.min(total, target))} y1={y(impliedCap)} y2={y(impliedCap)} stroke="var(--brand)" strokeWidth="1.5" strokeDasharray="5 3" />
            <circle cx={x(Math.min(total, target))} cy={y(impliedCap)} r="5" fill="var(--brand)" stroke="white" strokeWidth="2" />
            <text x={pad.l + 6} y={y(impliedCap) - 6} fontSize="11" fontWeight="600" fill="var(--brand-ink)">
              Clears at {money(impliedCap)}
            </text>
          </>
        )}
      </svg>
      <figcaption className="mt-1 text-xs text-muted">
        Horizontal: total $ bid at or above each cap. Vertical: valuation cap. Where demand crosses the target sets the price for everyone.
      </figcaption>
    </figure>
  );
}
