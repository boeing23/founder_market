/* Demo data for Founder Market. All companies and people are fictional.
 * Run: npm run db:reset
 * Demo logins (password: demo1234):
 *   founder  maya@demo.co   (Shelterlink — open, oversubscribed)
 *   investor alex@demo.co   (has bids + one funded allocation)
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { clear } from "../lib/clearing";

const prisma = new PrismaClient();
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const now = Date.now();
const at = (msFromNow: number) => new Date(now + msFromNow);

// Placeholder images live in public/seed/ (Unsplash covers, randomuser.me headshots) so the demo works offline.
const slug = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
const photo = (fullName: string) => `/seed/people/${slug(fullName.split(" ")[0]!)}.jpg`;
const cover = (startupName: string) => `/seed/covers/${slug(startupName)}.jpg`;

const INVESTORS = [
  { key: "alex", name: "Alex Rivera", firm: "Mission Street Ventures", headline: "GP, pre-seed civic & climate", checkMin: 25_000, checkMax: 250_000, sectors: "Civic, Climate, Hardware", thesis: "Backing founders who fix the city they live in. Lead or co-lead first checks." },
  { key: "priya", name: "Priya Shah", firm: "Fogline Capital", headline: "Partner, ex-founder (2 exits)", checkMin: 100_000, checkMax: 500_000, sectors: "AI, Dev Tools, Fintech", thesis: "Technical founders with a sharp insight about a boring workflow." },
  { key: "sam", name: "Sam Okafor", firm: "Bayline Partners", headline: "Principal, seed fund ($60M)", checkMin: 50_000, checkMax: 300_000, sectors: "Health, Civic, Consumer", thesis: "Underserved customers, real distribution wedge." },
  { key: "elena", name: "Elena Park", firm: "Twin Peaks Seed", headline: "Solo GP", checkMin: 25_000, checkMax: 150_000, sectors: "Fintech, Consumer, AI", thesis: "SMB software and marketplaces with day-one revenue." },
  { key: "jordan", name: "Jordan Lee", firm: null, headline: "Angel, ex-eng lead at a payments company", checkMin: 10_000, checkMax: 50_000, sectors: "Dev Tools, Fintech", thesis: "Small checks, fast decisions, hands-on with engineering hiring." },
  { key: "chris", name: "Chris Wu", firm: "Embarcadero Angels", headline: "Angel syndicate lead (40 members)", checkMin: 50_000, checkMax: 400_000, sectors: "Hardware, Climate, Health", thesis: "Syndicates into hard problems with long runways." },
] as const;
type InvKey = (typeof INVESTORS)[number]["key"];

type SeedStartup = {
  founder: { name: string; email: string };
  company: {
    name: string; oneLiner: string; sector: string; subsector: string; location: string; stage: string;
    problem: string; targetCustomer: string; marketSize: string; whyNow: string; solution: string; insight: string;
    competitors: string; businessModel?: string; demoVideoUrl?: string; liveUrl?: string; deckUrl?: string;
    entityType?: string; ipAssigned?: boolean; accelerator?: string;
  };
  team: { name: string; title: string; headline: string; background: string; whyMe?: string; priorStartups?: string; isTechnical: boolean; fullTime?: boolean; yearsTogether?: number; equityPct?: number; linkedinUrl?: string; githubUrl?: string }[];
  metrics: { kind: string; label: string; value: number; unit?: string; source?: string; pinned?: boolean }[];
  round: {
    targetAmount: number; minCheck: number; floorCap: number; useOfFunds: string; runwayMonths: number; milestone: string;
    priorFunding?: number; priorInvestors?: string; committedOffPlatform?: number; optionPoolPct?: number;
    openedAgo: number; closesIn: number; finalize?: boolean;
  };
  bids: { by: InvKey; amount: number; cap: number; note?: string; anonymous?: boolean; ago: number }[];
  questions?: { by: InvKey; body: string; answer?: string }[];
};

const STARTUPS: SeedStartup[] = [
  {
    founder: { name: "Maya Thompson", email: "maya@demo.co" },
    company: {
      name: "Shelterlink", oneLiner: "Real-time shelter bed availability for SF street outreach teams.", sector: "civic", subsector: "Housing",
      location: "Tenderloin, San Francisco", stage: "LAUNCHED",
      problem: "Outreach workers call 6–10 shelters by phone to find one open bed. By the time they find it, the person they're helping has often moved on.",
      targetCustomer: "City outreach teams and nonprofit shelter operators (SF has ~3,400 beds across 60+ sites).",
      marketSize: "$1.2B: ~4,000 US cities/counties × $300k/yr for coordinated-entry software",
      whyNow: "HUD now requires coordinated entry data, and SF just funded 1,000 new beds. Shelters finally have tablets at the front desk.",
      solution: "A tablet check-in app for shelters that updates bed counts live, plus a map for outreach workers to reserve a bed for 2 hours.",
      insight: "Shelters won't adopt another data system, but they will adopt something that cuts their phone calls. We sell to shelters on saved staff time and to cities on outcomes.",
      competitors: "Legacy HMIS vendors (batch reporting, no live beds), spreadsheets and phone trees. None do real-time reservations.",
      businessModel: "Per-site SaaS paid by the city: $400/site/month.",
      demoVideoUrl: "https://example.com/shelterlink-demo", liveUrl: "https://example.com/shelterlink", accelerator: "SF Civic Lab",
      ipAssigned: true,
    },
    team: [
      { name: "Maya Thompson", title: "CEO", headline: "Ex-outreach coordinator, 6 years in the Tenderloin", background: "Led a 12-person outreach team for a SF nonprofit. MPP, UC Berkeley.", whyMe: "I made those phone calls every night for six years. Every shelter director in SF has my number.", isTechnical: false, yearsTogether: 3, equityPct: 50, linkedinUrl: "https://linkedin.com/in/example" },
      { name: "Dev Patel", title: "CTO", headline: "Ex-staff engineer, logistics routing", background: "Built real-time dispatch systems for a last-mile delivery company. CS, Georgia Tech.", priorStartups: "Routewise (acquired 2022)", isTechnical: true, yearsTogether: 3, equityPct: 50, githubUrl: "https://github.com/example" },
    ],
    metrics: [
      { kind: "PILOT", label: "Shelters live", value: 14, unit: "sites", pinned: true, source: "VERIFIED" },
      { kind: "USERS", label: "Bed reservations / week", value: 620 },
      { kind: "LOI", label: "City LOIs", value: 2 },
    ],
    round: { targetAmount: 500_000, minCheck: 25_000, floorCap: 6_000_000, useOfFunds: "55% engineering, 30% city sales, 15% shelter onboarding", runwayMonths: 18, milestone: "50 shelters live and one paid city contract", priorFunding: 75_000, priorInvestors: "SF Civic Lab grant", openedAgo: 2 * DAY, closesIn: 5 * DAY },
    bids: [
      { by: "priya", amount: 200_000, cap: 10_000_000, note: "Can intro you to two county CIOs.", ago: 40 * HOUR },
      { by: "sam", amount: 150_000, cap: 9_000_000, note: "We back civic infra. Happy to lead.", ago: 30 * HOUR },
      { by: "elena", amount: 100_000, cap: 8_000_000, ago: 20 * HOUR },
      { by: "jordan", amount: 25_000, cap: 12_000_000, note: "Angel check, will help hire eng #2.", ago: 10 * HOUR },
      { by: "chris", amount: 200_000, cap: 7_000_000, anonymous: true, ago: 3 * HOUR },
    ],
    questions: [
      { by: "sam", body: "Who pays today in the 14 live shelters, and what does conversion to a paid city contract look like?", answer: "Pilots are free through Sept. SF HSH has an LOI for a paid rollout at $400/site/mo starting Q1, and Alameda County is our second LOI." },
      { by: "priya", body: "How do you keep bed counts accurate when front-desk staff forget to update?" },
    ],
  },
  {
    founder: { name: "Luis Ortega", email: "luis@demo.co" },
    company: {
      name: "Ledgerline", oneLiner: "AI bookkeeper that closes the books for SF restaurants in a day.", sector: "fintech", subsector: "SMB Finance",
      location: "SoMa, San Francisco", stage: "REVENUE",
      problem: "Independent restaurants close their books 6 weeks late, so owners find out they lost money on a menu change after it's too late.",
      targetCustomer: "Independent restaurants with 1–5 locations, $1–10M revenue.",
      marketSize: "$3.6B: 600k US independent restaurants × $500/mo", whyNow: "POS systems now expose clean APIs and LLMs can categorize messy vendor invoices reliably.",
      solution: "Connects POS, bank and vendor inboxes; categorizes every transaction; daily P&L by menu item.", insight: "Restaurant owners don't want bookkeeping, they want food cost per dish. We lead with that number.",
      competitors: "Generic bookkeeping services (slow, not restaurant-specific), accountants.", businessModel: "$450/location/month",
      deckUrl: "https://example.com/ledgerline-deck", ipAssigned: true,
    },
    team: [
      { name: "Luis Ortega", title: "CEO", headline: "Second-gen restaurant owner, ex-fintech PM", background: "Ran his family's 3 taquerias in the Mission; PM on lending products at a fintech.", whyMe: "I did these books by hand at midnight for 8 years.", isTechnical: false, yearsTogether: 2, equityPct: 55 },
      { name: "Hana Kim", title: "CTO", headline: "ML engineer, document AI", background: "Built invoice extraction models at an AP automation company. MS Stanford.", isTechnical: true, yearsTogether: 2, equityPct: 45 },
    ],
    metrics: [
      { kind: "MRR", label: "MRR", value: 18_400, unit: "$", pinned: true, source: "VERIFIED" },
      { kind: "USERS", label: "Restaurant locations", value: 41 },
      { kind: "GROWTH_PCT", label: "MoM growth", value: 22, unit: "%" },
    ],
    round: { targetAmount: 750_000, minCheck: 25_000, floorCap: 8_000_000, useOfFunds: "60% eng, 40% sales", runwayMonths: 20, milestone: "$100k MRR", priorFunding: 150_000, priorInvestors: "Friends & family", openedAgo: 3 * DAY, closesIn: 9 * DAY },
    bids: [
      { by: "elena", amount: 150_000, cap: 14_000_000, note: "Love the day-one revenue.", ago: 60 * HOUR },
      { by: "priya", amount: 250_000, cap: 12_000_000, ago: 50 * HOUR },
      { by: "jordan", amount: 50_000, cap: 11_000_000, ago: 8 * HOUR },
    ],
  },
  {
    founder: { name: "Ava Chen", email: "ava@demo.co" },
    company: {
      name: "Tidewatch", oneLiner: "Street-level flood sensors and alerts for SF's bayside neighborhoods.", sector: "climate", subsector: "Resilience",
      location: "Dogpatch, San Francisco", stage: "PROTOTYPE",
      problem: "King tides and storms already flood Mission Bay and Dogpatch streets, and the city learns about it from 311 calls.",
      targetCustomer: "Public works departments and port authorities in coastal cities.", marketSize: "$900M: 300 US coastal cities × $3M sensor networks",
      whyNow: "Federal resilience grants (BRIC) now fund monitoring hardware; LoRaWAN coverage makes sensors cheap to run.",
      solution: "$90 solar sensors on storm drains + a forecast model that warns 6 hours ahead.", insight: "Drain-level water depth predicts street flooding better than tide gauges, and nobody measures it.",
      competitors: "Tide gauges (sparse), satellite flood maps (after the fact).", demoVideoUrl: "https://example.com/tidewatch-demo", ipAssigned: true,
    },
    team: [
      { name: "Ava Chen", title: "CEO", headline: "Hydrologist, ex-USGS", background: "8 years modeling coastal flooding. PhD civil engineering.", whyMe: "I built the flood model the port uses today, by hand, in Excel.", isTechnical: true, equityPct: 60 },
      { name: "Marcus Bell", title: "CTO", headline: "Embedded systems engineer", background: "Shipped IoT sensors for agriculture at scale (200k units).", isTechnical: true, equityPct: 40, yearsTogether: 1 },
    ],
    metrics: [
      { kind: "PILOT", label: "Sensors deployed", value: 38, unit: "sensors", pinned: true },
      { kind: "LOI", label: "City LOIs", value: 1 },
    ],
    round: { targetAmount: 400_000, minCheck: 20_000, floorCap: 5_000_000, useOfFunds: "Manufacture 500 sensors, 1 field engineer", runwayMonths: 16, milestone: "Full Mission Bay network + paid pilot", openedAgo: 6 * DAY, closesIn: 20 * HOUR },
    bids: [
      { by: "chris", amount: 150_000, cap: 7_000_000, note: "Syndicate is in for hardware climate.", ago: 4 * DAY },
      { by: "alex", amount: 100_000, cap: 6_500_000, note: "This is exactly our thesis.", ago: 2 * DAY },
      { by: "sam", amount: 30_000, cap: 6_000_000, ago: 1 * DAY },
    ],
  },
  {
    founder: { name: "Raj Malhotra", email: "raj@demo.co" },
    company: {
      name: "Quillstack", oneLiner: "Regression tests for LLM apps that run on every pull request.", sector: "devtools", subsector: "Testing",
      location: "Mission, San Francisco", stage: "LAUNCHED",
      problem: "Teams ship prompt changes blind; a one-word edit silently breaks 8% of customer conversations.", targetCustomer: "Engineering teams shipping LLM features (Series A–C).",
      marketSize: "$2B: 40k companies × $50k/yr", whyNow: "Every product team now has an LLM feature in production and no testing story for it.",
      solution: "Captures real traffic, turns it into eval suites, and fails CI when quality drops.", insight: "The best eval set is your own production traffic, not a benchmark.",
      competitors: "Eval libraries (DIY), observability tools (after the fact).", businessModel: "Usage-based, $500–5k/mo", liveUrl: "https://example.com/quillstack", deckUrl: "https://example.com/quillstack-deck", ipAssigned: true,
    },
    team: [
      { name: "Raj Malhotra", title: "CEO", headline: "Ex-ML infra lead", background: "Ran eval infra for a large consumer AI product.", isTechnical: true, priorStartups: "Tensorpad (shut down 2021)", equityPct: 50, yearsTogether: 4 },
      { name: "Sofia Alvarez", title: "CTO", headline: "Compiler engineer", background: "Built CI systems at a dev tools company.", isTechnical: true, equityPct: 50, yearsTogether: 4 },
    ],
    metrics: [
      { kind: "USERS", label: "Teams using it", value: 63, pinned: true },
      { kind: "MRR", label: "MRR", value: 9_200, unit: "$" },
    ],
    round: { targetAmount: 1_000_000, minCheck: 25_000, floorCap: 12_000_000, useOfFunds: "4 engineers", runwayMonths: 24, milestone: "$50k MRR", openedAgo: 2 * DAY, closesIn: 11 * DAY },
    bids: [
      { by: "priya", amount: 400_000, cap: 18_000_000, note: "Will lead. We know this space well.", ago: 30 * HOUR },
      { by: "jordan", amount: 50_000, cap: 16_000_000, ago: 26 * HOUR },
      { by: "elena", amount: 150_000, cap: 15_000_000, ago: 12 * HOUR },
      { by: "chris", amount: 300_000, cap: 14_000_000, ago: 6 * HOUR },
    ],
  },
  {
    founder: { name: "Grace Adeyemi", email: "grace@demo.co" },
    company: {
      name: "Clinicflow", oneLiner: "Multilingual AI intake for community health clinics.", sector: "health", subsector: "Clinics",
      location: "Oakland, CA", stage: "PROTOTYPE",
      problem: "Community clinic patients wait 40 minutes to fill out English-only forms; front desks re-type everything.", targetCustomer: "Federally qualified health centers (1,400 in the US).",
      marketSize: "$700M: 1,400 FQHCs × 10 sites × $50k/yr", whyNow: "Speech models now handle Cantonese, Tagalog and Spanish well enough for clinical intake.",
      solution: "Patients do intake by voice in their language on a kiosk; the EHR gets structured data.", insight: "Clinics measure success in minutes saved at the front desk, not patient NPS.",
      competitors: "Generic patient intake tablets (English-first).", demoVideoUrl: "https://example.com/clinicflow-demo", entityType: "DELAWARE_C_CORP", ipAssigned: false,
    },
    team: [{ name: "Grace Adeyemi", title: "CEO & CTO", headline: "Ex-clinic IT director, full-stack engineer", background: "Ran IT for a 9-site FQHC network.", whyMe: "I installed the kiosks that failed.", isTechnical: true, equityPct: 100 }],
    metrics: [{ kind: "PILOT", label: "Pilot clinics", value: 2, unit: "clinics", pinned: true }],
    round: { targetAmount: 600_000, minCheck: 25_000, floorCap: 7_000_000, useOfFunds: "Hire cofounder-level eng, HIPAA audit", runwayMonths: 18, milestone: "10 paying clinics", openedAgo: 1 * HOUR, closesIn: 13 * DAY },
    bids: [{ by: "sam", amount: 100_000, cap: 8_000_000, ago: 0.5 * HOUR }],
  },
  {
    founder: { name: "Tomás Rivera", email: "tomas@demo.co" },
    company: {
      name: "Mission Pantry", oneLiner: "Same-day surplus groceries from SF corner stores, 60% off.", sector: "consumer", subsector: "Food",
      location: "Mission, San Francisco", stage: "LAUNCHED",
      problem: "SF corner stores throw out ~$40k of food a year each while neighbors pay the highest grocery prices in the country.", targetCustomer: "SF residents within walking distance of a corner store.",
      marketSize: "$1.5B surplus food in top 20 US metros", whyNow: "California SB 1383 fines stores for food waste.", solution: "Stores post surplus bags at 4pm; buyers pick up by 8pm.",
      insight: "Corner stores, not supermarkets, have the worst waste and no existing channel.", competitors: "Surplus-food apps focused on restaurants and chains.",
      liveUrl: "https://example.com/missionpantry", ipAssigned: true,
    },
    team: [{ name: "Tomás Rivera", title: "CEO", headline: "Grew up behind the counter of his parents' store", background: "Ops lead at a grocery delivery startup.", isTechnical: false, equityPct: 70 }, { name: "June Park", title: "CTO", headline: "Mobile engineer", background: "iOS lead at a food delivery startup.", isTechnical: true, equityPct: 30 }],
    metrics: [{ kind: "USERS", label: "Weekly buyers", value: 1_150, pinned: true }, { kind: "OTHER", label: "Stores", value: 22 }],
    round: { targetAmount: 300_000, minCheck: 10_000, floorCap: 4_000_000, useOfFunds: "Store onboarding across 5 neighborhoods", runwayMonths: 14, milestone: "100 stores, 5k weekly buyers", openedAgo: 4 * HOUR, closesIn: 6 * DAY },
    bids: [],
  },
  {
    founder: { name: "Ben Okoro", email: "ben@demo.co" },
    company: {
      name: "Ampwise", oneLiner: "Smart panel retrofit that electrifies old SF Victorians without a service upgrade.", sector: "hardware", subsector: "Home",
      location: "Sunset, San Francisco", stage: "REVENUE",
      problem: "Heat pumps and EV chargers need a $15k electrical service upgrade in most pre-1940 SF homes.", targetCustomer: "Homeowners and electricians in older housing stock.",
      marketSize: "$6B: 30M US homes on 100A service", whyNow: "SF all-electric building code + IRA rebates.", solution: "A panel add-on that load-balances big appliances so they fit on existing service.",
      insight: "Big appliances rarely run at the same time; software can avoid the upgrade.", competitors: "Full smart panels ($4k+, need an electrician visit).",
      deckUrl: "https://example.com/ampwise-deck", ipAssigned: true, accelerator: "Hardware Garage SF",
    },
    team: [{ name: "Ben Okoro", title: "CEO", headline: "Licensed electrician turned EE", background: "10 years wiring SF homes; BSEE SFSU.", isTechnical: true, equityPct: 60 }, { name: "Lena Fischer", title: "COO", headline: "Ex-solar installer ops", background: "Scaled installs from 20 to 400/month.", isTechnical: false, equityPct: 40 }],
    metrics: [{ kind: "MRR", label: "Monthly revenue", value: 42_000, unit: "$", pinned: true, source: "VERIFIED" }],
    round: { targetAmount: 500_000, minCheck: 25_000, floorCap: 6_000_000, useOfFunds: "UL certification, first 1,000 units", runwayMonths: 18, milestone: "UL listing + 1,000 installs", openedAgo: 12 * DAY, closesIn: -2 * DAY, finalize: true },
    bids: [
      { by: "chris", amount: 250_000, cap: 11_000_000, ago: 11 * DAY },
      { by: "alex", amount: 100_000, cap: 10_000_000, note: "Retrofits are how SF actually electrifies.", ago: 10 * DAY },
      { by: "sam", amount: 200_000, cap: 9_000_000, ago: 8 * DAY },
      { by: "elena", amount: 100_000, cap: 7_000_000, ago: 5 * DAY },
    ],
  },
  {
    founder: { name: "Kai Nakamura", email: "kai@demo.co" },
    company: {
      name: "Nightshift", oneLiner: "AI agents that run overnight IT ops for hospitals and hotels.", sector: "ai", subsector: "Agents",
      location: "Hayes Valley, San Francisco", stage: "REVENUE",
      problem: "24/7 businesses pay $200k/yr for night IT staff who mostly reset passwords and restart services.", targetCustomer: "Mid-size hospitals and hotel groups.",
      marketSize: "$4B: 25k US 24/7 operators × $150k", whyNow: "Agents can now safely run runbooks with human approval for risky steps.",
      solution: "Agents execute existing runbooks, page a human only when needed, and write the incident report.", insight: "Runbooks already exist; nobody wants to read them at 3am.",
      competitors: "Managed service providers, IT ticketing automation.", businessModel: "$8k/site/month", demoVideoUrl: "https://example.com/nightshift-demo", deckUrl: "https://example.com/nightshift-deck", ipAssigned: true,
    },
    team: [
      { name: "Kai Nakamura", title: "CEO", headline: "Ex-SRE manager, hospital network", background: "Ran on-call for 30 hospitals.", isTechnical: true, priorStartups: "Pagerline (acquired 2020)", equityPct: 50, yearsTogether: 5 },
      { name: "Olivia Grant", title: "CTO", headline: "Agent systems researcher", background: "Published on tool-using LLM agents.", isTechnical: true, equityPct: 50, yearsTogether: 5 },
    ],
    metrics: [{ kind: "MRR", label: "MRR", value: 64_000, unit: "$", pinned: true, source: "VERIFIED" }, { kind: "GROWTH_PCT", label: "MoM growth", value: 31, unit: "%" }],
    round: { targetAmount: 1_500_000, minCheck: 50_000, floorCap: 15_000_000, useOfFunds: "Security certification, 5 engineers", runwayMonths: 24, milestone: "$300k MRR", priorFunding: 500_000, priorInvestors: "Two operator angels", committedOffPlatform: 200_000, optionPoolPct: 10, openedAgo: 3 * DAY, closesIn: 4 * DAY },
    bids: [
      { by: "priya", amount: 500_000, cap: 30_000_000, note: "Leading. Term sheet ready.", ago: 70 * HOUR },
      { by: "chris", amount: 400_000, cap: 26_000_000, ago: 50 * HOUR },
      { by: "alex", amount: 150_000, cap: 22_000_000, ago: 40 * HOUR },
      { by: "elena", amount: 150_000, cap: 25_000_000, ago: 20 * HOUR },
      { by: "sam", amount: 300_000, cap: 24_000_000, ago: 10 * HOUR },
      { by: "jordan", amount: 50_000, cap: 28_000_000, anonymous: true, ago: 4 * HOUR },
    ],
    questions: [{ by: "sam", body: "What's the blast radius if an agent runs the wrong runbook step?", answer: "Every destructive step requires human approval by policy; agents can only run allow-listed commands. Zero incidents in 11k runs." }],
  },
];

async function main() {
  await prisma.$transaction([
    prisma.allocation.deleteMany(),
    prisma.question.deleteMany(),
    prisma.bid.deleteMany(),
    prisma.round.deleteMany(),
    prisma.metric.deleteMany(),
    prisma.teamMember.deleteMany(),
    prisma.startup.deleteMany(),
    prisma.user.deleteMany(),
  ]);

  const passwordHash = await bcrypt.hash("demo1234", 10);
  const inv = {} as Record<InvKey, string>;
  for (const i of INVESTORS) {
    const u = await prisma.user.create({
      data: { email: `${i.key}@demo.co`, name: i.name, avatarUrl: photo(i.name), role: "INVESTOR", passwordHash, firm: i.firm, headline: i.headline, location: "San Francisco", checkMin: i.checkMin, checkMax: i.checkMax, sectors: i.sectors, thesis: i.thesis },
    });
    inv[i.key] = u.id;
  }

  for (const s of STARTUPS) {
    const founder = await prisma.user.create({
      data: { email: s.founder.email, name: s.founder.name, avatarUrl: photo(s.founder.name), role: "FOUNDER", passwordHash, location: s.company.location },
    });
    const { openedAgo, closesIn, finalize, ...terms } = s.round;
    const startup = await prisma.startup.create({
      data: {
        ...s.company,
        coverUrl: cover(s.company.name),
        founderId: founder.id,
        team: { create: s.team.map((m, i) => ({ ...m, photoUrl: photo(m.name), order: i, userId: i === 0 ? founder.id : null })) },
        metrics: { create: s.metrics.map((m) => ({ ...m, pinned: !!m.pinned, source: m.source ?? "SELF" })) },
        rounds: {
          create: {
            ...terms,
            status: closesIn <= 0 ? "CLOSED" : "OPEN",
            opensAt: at(-openedAgo),
            closesAt: at(closesIn),
          },
        },
      },
      include: { rounds: true },
    });
    const round = startup.rounds[0]!;

    for (const b of s.bids) {
      await prisma.bid.create({
        data: { roundId: round.id, investorId: inv[b.by], amount: b.amount, cap: b.cap, note: b.note, anonymous: !!b.anonymous, createdAt: at(-b.ago) },
      });
    }
    for (const [i, q] of (s.questions ?? []).entries()) {
      await prisma.question.create({
        data: { roundId: round.id, askerId: inv[q.by], body: q.body, answer: q.answer, answeredAt: q.answer ? at(-(i + 1) * HOUR) : null, createdAt: at(-(i + 2) * 5 * HOUR) },
      });
    }

    if (finalize) {
      const bids = await prisma.bid.findMany({ where: { roundId: round.id } });
      const r = clear(bids, round.targetAmount, round.minCheck);
      await prisma.allocation.createMany({
        data: r.winners.map((w) => ({ roundId: round.id, investorId: w.investorId, amount: w.filled, clearingCap: r.clearingCap! })),
      });
      await prisma.bid.updateMany({ where: { id: { in: r.winners.map((w) => w.bidId) } }, data: { status: "WON" } });
      await prisma.bid.updateMany({ where: { id: { in: r.loserBidIds } }, data: { status: "LOST" } });
      await prisma.round.update({ where: { id: round.id }, data: { status: "FINALIZED", clearingCap: r.clearingCap } });
    }
  }

  const counts = await Promise.all([prisma.user.count(), prisma.round.count(), prisma.bid.count()]);
  console.log(`Seeded ${counts[0]} users, ${counts[1]} rounds, ${counts[2]} bids. Password for all demo accounts: demo1234`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
