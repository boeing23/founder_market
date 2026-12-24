import { z } from "zod";
import { ENTITY_TYPES, METRIC_KINDS, SECTORS, STAGES } from "./constants";

const blankToUndef = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);
const optText = (max: number) => z.preprocess(blankToUndef, z.string().trim().max(max).optional());
const optUrl = z.preprocess(blankToUndef, z.string().trim().url("Must be a full URL (https://…)").optional());
const optInt = (min: number, max: number) =>
  z.preprocess((v) => (v === "" || v == null || Number.isNaN(v) ? undefined : Number(v)), z.number().int().min(min).max(max).optional());
const text = (min: number, max: number, label: string) =>
  z.string().trim().min(min, `${label}: at least ${min} characters`).max(max, `${label}: at most ${max} characters`);
const enumOf = <T extends readonly { value: string }[]>(arr: T) =>
  z.enum(arr.map((x) => x.value) as [T[number]["value"], ...T[number]["value"][]]);

export const signupSchema = z.object({
  name: text(2, 60, "Name"),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(8, "Password: at least 8 characters"),
  role: z.enum(["FOUNDER", "INVESTOR"]),
  firm: optText(80),
});

export const companySchema = z.object({
  name: text(2, 60, "Startup name"),
  oneLiner: text(10, 140, "One-liner"),
  sector: z.enum(SECTORS.map((s) => s.slug) as [string, ...string[]]),
  subsector: optText(40),
  coverUrl: optUrl,
  location: text(2, 80, "Location"),
  stage: enumOf(STAGES),
  problem: text(10, 280, "Problem"),
  targetCustomer: text(3, 200, "Target customer"),
  marketSize: text(3, 200, "Market size"),
  whyNow: text(10, 500, "Why now"),
  solution: text(10, 1000, "Solution"),
  insight: text(10, 500, "Insight"),
  competitors: text(3, 500, "Competitors"),
  businessModel: optText(300),
  demoVideoUrl: optUrl,
  liveUrl: optUrl,
  deckUrl: optUrl,
  entityType: enumOf(ENTITY_TYPES),
  ipAssigned: z.boolean(),
  accelerator: optText(60),
});

export const teamMemberSchema = z.object({
  name: text(2, 60, "Name"),
  title: text(2, 40, "Title"),
  headline: text(2, 120, "Headline"),
  background: text(10, 500, "Background"),
  whyMe: optText(400),
  priorStartups: optText(200),
  photoUrl: optUrl,
  linkedinUrl: optUrl,
  githubUrl: optUrl,
  isTechnical: z.boolean(),
  fullTime: z.boolean(),
  yearsTogether: optInt(0, 50),
  equityPct: optInt(0, 100),
});

export const metricSchema = z.object({
  kind: enumOf(METRIC_KINDS),
  label: text(2, 40, "Metric label"),
  value: z.coerce.number().int().min(0),
  unit: optText(10),
  pinned: z.boolean(),
});

export const roundTermsSchema = z
  .object({
    targetAmount: z.coerce.number().int().min(50_000, "Target: at least $50k").max(10_000_000, "Target: at most $10M"),
    minCheck: z.coerce.number().int().min(1_000, "Min check: at least $1k"),
    floorCap: z.coerce.number().int().min(500_000, "Floor cap: at least $500k").max(500_000_000),
    useOfFunds: text(5, 300, "Use of funds"),
    runwayMonths: z.coerce.number().int().min(1).max(60),
    milestone: text(5, 300, "Milestone"),
    priorFunding: z.coerce.number().int().min(0),
    priorInvestors: optText(200),
    committedOffPlatform: z.coerce.number().int().min(0),
    optionPoolPct: optInt(0, 30),
    durationDays: z.coerce.number().int().min(1).max(14),
  })
  .refine((r) => r.minCheck <= r.targetAmount, { message: "Min check can't exceed the target", path: ["minCheck"] });

export const listingSchema = z
  .object({
    company: companySchema,
    team: z.array(teamMemberSchema).min(1, "Add at least one founder").max(5),
    metrics: z.array(metricSchema).max(6),
    round: roundTermsSchema,
    publish: z.boolean(),
  })
  .refine((l) => l.company.demoVideoUrl || l.company.deckUrl || l.company.liveUrl, {
    message: "Add a demo video, live link, or deck so VCs can see what you built",
    path: ["company", "demoVideoUrl"],
  });

export type ListingInput = z.input<typeof listingSchema>;

export const bidSchema = z.object({
  amount: z.coerce.number().int().min(1),
  cap: z.coerce.number().int().min(100_000),
  note: optText(280),
  anonymous: z.boolean(),
});

export const questionSchema = z.object({ body: text(5, 500, "Question") });
export const answerSchema = z.object({ answer: text(2, 1000, "Answer") });

export const investorProfileSchema = z.object({
  name: text(2, 60, "Name"),
  firm: optText(80),
  headline: optText(120),
  location: optText(80),
  linkedinUrl: optUrl,
  checkMin: optInt(0, 100_000_000),
  checkMax: optInt(0, 100_000_000),
  sectors: optText(200),
  thesis: optText(600),
});

/** First error message, for compact form feedback. */
export function firstError(err: z.ZodError): string {
  const i = err.issues[0];
  return i ? i.message : "Invalid input";
}
