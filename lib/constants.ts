export type Role = "FOUNDER" | "INVESTOR";
export type RoundStatus = "DRAFT" | "OPEN" | "CLOSED" | "FINALIZED";
export type BidStatus = "ACTIVE" | "WITHDRAWN" | "VETOED" | "WON" | "LOST";

export const SECTORS = [
  { slug: "ai", label: "AI", subs: ["Agents", "Infra", "Vertical AI"], hue: 262 },
  { slug: "fintech", label: "Fintech", subs: ["Payments", "SMB Finance", "Insurance"], hue: 152 },
  { slug: "health", label: "Health", subs: ["Clinics", "Mental Health", "Biotech"], hue: 350 },
  { slug: "climate", label: "Climate", subs: ["Energy", "Resilience", "Mobility"], hue: 190 },
  { slug: "civic", label: "Civic", subs: ["Housing", "Public Safety", "GovTech"], hue: 28 },
  { slug: "devtools", label: "Dev Tools", subs: ["Testing", "Observability", "Security"], hue: 220 },
  { slug: "consumer", label: "Consumer", subs: ["Food", "Marketplaces", "Social"], hue: 45 },
  { slug: "hardware", label: "Hardware", subs: ["Home", "Robotics", "Sensors"], hue: 0 },
] as const;

export type SectorSlug = (typeof SECTORS)[number]["slug"];

export const sectorLabel = (slug: string) => SECTORS.find((s) => s.slug === slug)?.label ?? slug;

export const STAGES = [
  { value: "IDEA", label: "Idea" },
  { value: "PROTOTYPE", label: "Prototype" },
  { value: "LAUNCHED", label: "Launched" },
  { value: "REVENUE", label: "Revenue" },
] as const;

export const stageLabel = (v: string) => STAGES.find((s) => s.value === v)?.label ?? v;

export const METRIC_KINDS = [
  { value: "USERS", label: "Users" },
  { value: "MRR", label: "MRR" },
  { value: "GROWTH_PCT", label: "Growth %" },
  { value: "WAITLIST", label: "Waitlist" },
  { value: "LOI", label: "LOIs" },
  { value: "PILOT", label: "Pilots" },
  { value: "OTHER", label: "Other" },
] as const;

export const ENTITY_TYPES = [
  { value: "DELAWARE_C_CORP", label: "Delaware C-Corp" },
  { value: "LLC", label: "LLC" },
  { value: "NOT_INCORPORATED", label: "Not incorporated yet" },
] as const;

export const FEED_FILTERS = [
  { slug: "hot", label: "Hot Rounds" },
  { slug: "nearly", label: "Nearly Filled" },
  { slug: "new", label: "Just Launched" },
  { slug: "closing", label: "Closing Soon" },
  { slug: "sf", label: "SF-Based" },
  { slug: "funded", label: "Recently Funded" },
] as const;
