import { avatarStyle, coverStyle } from "@/lib/cover";
import { initials } from "@/lib/format";

/* eslint-disable @next/next/no-img-element -- user-supplied URLs from any host; plain <img> avoids remotePatterns config */

export function Avatar({ name, src, size = 32, className = "" }: { name: string; src?: string | null; size?: number; className?: string }) {
  if (src)
    return (
      <img
        src={src}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        className={`shrink-0 rounded-full bg-soft object-cover ${className}`}
        style={{ width: size, height: size }}
      />
    );
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold ${className}`}
      style={{ ...avatarStyle(name), width: size, height: size, fontSize: size * 0.38 }}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}

export function ProgressBar({ pct, className = "" }: { pct: number; className?: string }) {
  return (
    <div className={`h-1.5 w-full overflow-hidden bg-line ${className}`} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full bg-bar transition-[width] duration-700" style={{ width: `${Math.min(100, pct)}%` }} />
    </div>
  );
}

export function Cover({
  seed,
  sector,
  name,
  src,
  size = "md",
  className = "",
}: {
  seed: string;
  sector: string;
  name: string;
  src?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  if (src)
    return (
      <div className={`relative overflow-hidden bg-soft ${className}`} style={coverStyle(seed, sector)}>
        <img src={src} alt={name ? `${name} cover image` : ""} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
      </div>
    );
  const text = { sm: "text-lg", md: "text-3xl", lg: "text-5xl md:text-6xl" }[size];
  return (
    <div className={`relative flex items-end overflow-hidden ${className}`} style={coverStyle(seed, sector)}>
      <div className="absolute inset-0 opacity-[0.12]" style={{ backgroundImage: "radial-gradient(white 1px, transparent 1px)", backgroundSize: "14px 14px" }} />
      <span className={`relative p-4 font-black uppercase leading-[0.9] tracking-tight text-white drop-shadow-sm ${text}`}>{name}</span>
    </div>
  );
}

export function Badge({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "brand" | "warn" | "danger" | "dark" }) {
  const tones = {
    neutral: "bg-soft text-ink/80 border-line",
    brand: "bg-brand/10 text-brand-ink border-brand/20",
    warn: "bg-warn/10 text-warn border-warn/20",
    danger: "bg-danger/10 text-danger border-danger/20",
    dark: "bg-ink text-white border-ink",
  };
  return <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

export function VerifiedIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={`${className} text-bar`} fill="currentColor" aria-label="Verified">
      <path d="M10 1.5l2.2 1.6 2.7-.2.9 2.6 2.3 1.4-.6 2.6.6 2.6-2.3 1.4-.9 2.6-2.7-.2L10 18.5l-2.2-1.6-2.7.2-.9-2.6-2.3-1.4.6-2.6-.6-2.6 2.3-1.4.9-2.6 2.7.2L10 1.5z" />
      <path d="M6.5 10.2l2.3 2.3 4.7-4.9" fill="none" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Clock({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
      <circle cx="10" cy="10" r="7.5" />
      <path d="M10 6v4.2l2.6 1.6" strokeLinecap="round" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand text-white">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M4 18l5-6 4 3 7-9" />
          <path d="M15 6h5v5" />
        </svg>
      </span>
      <span className="text-[19px] font-extrabold tracking-tight">
        founder<span className="text-brand">market</span>
      </span>
    </span>
  );
}
