# Founder Market — Design

> **Stop chasing warm intros. Post your round, let VCs compete for it.**
> Hackathon theme: make SF better.

Founders post a pre-seed round. Investors place open bids (check size + valuation cap). When the round closes, a uniform-price auction picks the winners, everyone in the round gets the same cap, and the founder can veto investors. For the hackathon, bids are **non-binding indications of interest**.

---

## 1. Product rules (locked)

| Decision | Choice |
|---|---|
| What investors bid | Amount ($) + valuation cap ($) + optional value-add note |
| Instrument | Post-money SAFE |
| Clearing | Uniform-price auction, founder veto |
| Visibility | Open order book. All bids are visible live; an investor can choose to bid anonymously |

### Clearing algorithm
Input: the round's `ACTIVE` bids (vetoed and withdrawn bids are excluded), `targetAmount`, `minCheck`.

1. Sort bids by `cap` (highest first). Ties go to the earlier `createdAt`.
2. Walk down the list, filling bids until the cumulative amount reaches `targetAmount`.
3. The last bid that crosses the target is **partially filled** with the remainder. If the remainder is below `minCheck`, it is dropped and the round closes slightly under target.
4. **Clearing cap = the lowest cap among the filled bids.** Every winner invests at that cap.
5. **Undersubscribed** (total < target): every valid bid wins at the lowest cap. The founder either finalizes a partial raise or extends `closesAt` once.

`floorCap` is enforced at bid time, so the clearing cap is always at least the founder's floor.

The same function runs **live on every read** and gives the "implied clearing cap" and "% subscribed" shown while the round is open. One function, no drift.

### Round lifecycle
```
DRAFT ──publish──▶ OPEN ──closesAt passes / founder closes early──▶ CLOSED ──founder finalizes──▶ FINALIZED
                    │  bids, edits, withdrawals          │  no new bids; founder can still veto   │  Allocation rows written,
                    │  founder can veto                  │  and preview the result                │  bids marked WON / LOST
```
`CLOSED` is computed lazily: any read or write after `closesAt` treats the round as closed. No cron job needed.

---

## 2. Founder profile: what a VC needs to decide

At pre-seed there is almost no data, so VCs weigh **team > market > insight > early traction**. The profile is ordered the same way: team first. Required fields block `publishRound`; optional fields raise a **profile strength** score shown only to the founder, as a nudge.

### 2.1 VC questions → profile fields

| VC question | Section | Fields | Required |
|---|---|---|---|
| **TEAM** | | | |
| Who are you, why you? | Team | name, title, photo, headline, LinkedIn, background, *why me* (founder–market fit) | ✅ (why me optional) |
| Can they build it? | Team | `isTechnical` flag, GitHub/portfolio | ✅ flag |
| Are they committed? | Team | full-time yes/no | ✅ |
| Will the cofounders stick together? | Team | years worked together, equity split | optional |
| Have they done it before? | Team | prior startups + outcome | optional |
| **PROBLEM & MARKET** | | | |
| What problem, for whom? | Company | problem (≤280 chars), target customer | ✅ |
| How big can it get? | Company | market size + one line of bottom-up math | ✅ |
| Why now? | Company | what changed: tech, regulation, behavior | ✅ |
| **PRODUCT & INSIGHT** | | | |
| What did you build? | Company | solution, stage, demo video (≤2 min), live link, deck | ✅ demo or deck |
| What do you know that others don't? | Company | insight / unfair advantage | ✅ |
| Who else is doing this? | Company | competitors + how you're different | ✅ |
| How do you make money? | Company | business model, pricing | optional |
| **TRACTION** | | | |
| Does anyone want it? | Traction | metrics: users, MRR, growth %, waitlist, LOIs, pilots; each tagged *self-reported* or *verified*; one pinned to the feed card | optional (≥1 strongly encouraged) |
| **THE DEAL** | | | |
| What are the terms? | Round | target, min check, floor cap | ✅ |
| What does the money buy? | Round | use of funds, runway months, milestone it reaches | ✅ |
| Who's already in? | Round | prior funding, prior investors, accelerator, $ committed off-platform | optional |
| Is the company clean? | Round | entity type, IP assigned to company, option pool % | ✅ entity type |

### 2.2 Trust signals
Self-reported numbers are cheap, so the UI marks what can be checked:
- **Linked profiles**: LinkedIn and GitHub links (hackathon: link only; later: OAuth-verified).
- **Verified revenue** *(stretch)*: connect Stripe read-only → "Verified MRR" badge on the metric.
- **Order book**: who has already bid and at what cap. This is the platform's strongest signal, and no other profile has it.
- **Accelerator / prior investors**: listed.

### 2.3 VC tools on the round page
- **Public Q&A**: investors ask, the founder answers once, and every bidder sees the answer. Founders don't repeat the same call 20 times.
- **Feed filters**: sector, stage, location (SF-based badge), raise size, cap range, closing soon.
- **Investor profiles**: founders see each bidder's firm, check range, sectors and thesis, and use them for veto decisions.

### 2.4 Round page layout (VC reading order)
```
┌ Header: logo · name · one-liner · sector · SF badge · time left ──────────┐
│ Team cards (photo, title, background, technical / full-time badges)       │
│ Problem → Why now → Solution + demo video → Insight → Competitors         │
│ Traction metrics (verified badges)                                        │
│ The deal: terms · use of funds · runway · who's already in                │
├ Right rail (sticky): % subscribed · implied cap · demand chart ───────────┤
│                    order book · [Place bid]                               │
└ Q&A thread ───────────────────────────────────────────────────────────────┘
```

### 2.5 Hackathon scope
Build: team cards, company sections, traction list, round extras, Q&A, feed filters, profile-strength meter. Skip: OAuth verification, Stripe, private data room.

---

## 3. Backend infrastructure

| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js 15 (App Router)**, TypeScript | One deployable unit for UI and API |
| DB | **SQLite** via **Prisma 6** | No setup, a single file, quick to reseed for the demo |
| Auth | **Auth.js v5 (NextAuth)**, Credentials provider (email + password, bcrypt), **JWT sessions** | Works without an email service or OAuth app; JWT means no session table |
| Roles | `role` on `User` (`FOUNDER` \| `INVESTOR`), chosen at signup, embedded in the JWT | Middleware gates routes without a DB hit |
| Mutations | **Server Actions** | Type-safe, no hand-written fetch code, call `revalidatePath` after writes |
| Live reads | Route Handler `GET /api/rounds/[id]/book`, polled every **2s** with SWR | SQLite has no realtime. Polling is reliable and good enough for the demo |
| Validation | **zod** schemas shared by the client form and the server action | One source of truth |
| Money | **Whole dollars as `Int`** | No float errors. Int32 holds up to $2.1B, plenty for caps |
| Seed | `prisma/seed.ts`: 2 founders, 5 investors, 3 rounds with bids | One command resets the demo |
| Deploy | Local `npm run dev` for the demo; **Fly.io + volume** if hosted | Vercel can't persist SQLite. For Vercel, switch the provider to Postgres (Neon) with a one-line change |

### Request flow
```
Browser ──Server Action──▶ auth() check ─▶ zod validate ─▶ domain rule check ─▶ Prisma tx ─▶ revalidatePath
Browser ──SWR poll 2s───▶ GET /api/rounds/[id]/book ─▶ load bids ─▶ clear(bids) ─▶ JSON { book, impliedCap, pctSubscribed }
```

---

## 4. Data model (`prisma/schema.prisma`)

SQLite in Prisma doesn't use native enums here; status fields are `String`, constrained by zod and TS union types.

```prisma
datasource db { provider = "sqlite"; url = env("DATABASE_URL") }
generator client { provider = "prisma-client-js" }

model User {
  id           String   @id @default(cuid())
  email        String   @unique
  passwordHash String
  name         String
  role         String   // "FOUNDER" | "INVESTOR"
  headline     String?
  location     String?
  avatarUrl    String?
  linkedinUrl  String?
  // investor-only (shown to founders, used for veto decisions)
  firm         String?
  checkMin     Int?     // $
  checkMax     Int?     // $
  sectors      String?  // comma-separated
  thesis       String?
  createdAt    DateTime @default(now())
  startups     Startup[]
  bids         Bid[]
  allocations  Allocation[]
  questions    Question[]
}

model Startup {
  id             String   @id @default(cuid())
  founderId      String   // account that owns the listing
  founder        User     @relation(fields: [founderId], references: [id])
  name           String
  logoUrl        String?
  oneLiner       String
  sector         String   // "AI" | "FINTECH" | "HEALTH" | "CLIMATE" | "CIVIC" | ...
  location       String   // city or SF neighborhood
  stage          String   // "IDEA" | "PROTOTYPE" | "LAUNCHED" | "REVENUE"
  problem        String
  targetCustomer String
  marketSize     String   // "$4B: 200k clinics × $20k/yr"
  whyNow         String
  solution       String
  insight        String   // what the founder knows that others don't
  competitors    String
  businessModel  String?
  demoVideoUrl   String?
  liveUrl        String?
  deckUrl        String?
  entityType     String   @default("DELAWARE_C_CORP") // | "LLC" | "NOT_INCORPORATED"
  ipAssigned     Boolean  @default(false)
  accelerator    String?
  createdAt      DateTime @default(now())
  team           TeamMember[]
  metrics        Metric[]
  rounds         Round[]
}

model TeamMember {
  id            String   @id @default(cuid())
  startupId     String
  startup       Startup  @relation(fields: [startupId], references: [id], onDelete: Cascade)
  userId        String?  // set when the member has an account
  name          String
  title         String   // "CEO", "CTO"
  photoUrl      String?
  headline      String
  linkedinUrl   String?
  githubUrl     String?
  background    String   // prior companies, schools, notable work
  whyMe         String?  // founder–market fit
  priorStartups String?  // "Acme (acquired 2023)"
  isTechnical   Boolean  @default(false)
  fullTime      Boolean  @default(true)
  yearsTogether Int?     // with the other cofounders
  equityPct     Int?
  order         Int      @default(0)
}

model Metric {
  id        String   @id @default(cuid())
  startupId String
  startup   Startup  @relation(fields: [startupId], references: [id], onDelete: Cascade)
  kind      String   // "USERS" | "MRR" | "GROWTH_PCT" | "WAITLIST" | "LOI" | "PILOT" | "OTHER"
  label     String   // "Paying clinics"
  value     Int
  unit      String?  // "$", "%", "users"
  asOf      DateTime
  source    String   @default("SELF") // "SELF" | "VERIFIED"
  pinned    Boolean  @default(false)  // headline metric on the feed card
}

model Round {
  id           String   @id @default(cuid())
  startupId    String
  startup      Startup  @relation(fields: [startupId], references: [id])
  targetAmount Int      // $
  minCheck     Int      // $
  floorCap     Int      // $
  instrument   String   @default("POST_MONEY_SAFE")
  status       String   @default("DRAFT") // "DRAFT" | "OPEN" | "CLOSED" | "FINALIZED"
  opensAt      DateTime?
  closesAt     DateTime?
  extended     Boolean  @default(false)
  clearingCap  Int?     // set on finalize
  useOfFunds   String   // "60% eng, 30% GTM, 10% ops"
  runwayMonths Int
  milestone    String   // what this money gets the company to
  priorFunding Int      @default(0) // $ raised before this round
  priorInvestors String?
  committedOffPlatform Int @default(0) // $ already committed outside the auction
  optionPoolPct Int?
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt
  bids         Bid[]
  allocations  Allocation[]
  questions    Question[]
  @@index([status, closesAt])
}

model Bid {
  id         String   @id @default(cuid())
  roundId    String
  round      Round    @relation(fields: [roundId], references: [id])
  investorId String
  investor   User     @relation(fields: [investorId], references: [id])
  amount     Int      // $
  cap        Int      // $
  note       String?
  anonymous  Boolean  @default(false)
  status     String   @default("ACTIVE") // "ACTIVE" | "WITHDRAWN" | "VETOED" | "WON" | "LOST"
  createdAt  DateTime @default(now())  // tie-break: reset when amount/cap edited
  updatedAt  DateTime @updatedAt
  @@unique([roundId, investorId])      // one bid per investor per round; edits update it
  @@index([roundId, status])
}

model Allocation {
  id          String   @id @default(cuid())
  roundId     String
  round       Round    @relation(fields: [roundId], references: [id])
  investorId  String
  investor    User     @relation(fields: [investorId], references: [id])
  amount      Int      // filled $ (may be partial)
  clearingCap Int
  createdAt   DateTime @default(now())
  @@unique([roundId, investorId])
}

model Question {
  id         String    @id @default(cuid())
  roundId    String
  round      Round     @relation(fields: [roundId], references: [id])
  askerId    String
  asker      User      @relation(fields: [askerId], references: [id])
  body       String
  answer     String?
  answeredAt DateTime?
  createdAt  DateTime  @default(now())
}
```

---

## 5. API surface

### Server Actions (`app/actions/*.ts`)
| Action | Who | Rules |
|---|---|---|
| `signupAction` / `loginAction` / `logoutAction` | anyone | email unique; bcrypt hash; signs in and redirects by role |
| `createListing({company, team, metrics, round, publish})` | FOUNDER | Validated as one object by `listingSchema`: every required field (§2.1), ≥1 team member, demo/deck/live link. The wizard checks each step on the client with the same zod schemas. Creates the startup, team, metrics and round in one write; `publish` → OPEN, else DRAFT. Metrics are always `SELF`. |
| `updateInvestorProfile(data)` | INVESTOR | firm, check range, sectors, thesis |
| `publishRound(roundId, durationDays)` | owner | DRAFT → OPEN; 1–14 days |
| `placeBid(roundId, {amount, cap, note, anonymous})` | INVESTOR | round OPEN and before `closesAt`; `minCheck ≤ amount ≤ target`; `cap ≥ floorCap`; upsert on (round, investor); a declined investor can't rebid; changing terms resets tie-break time |
| `withdrawBid(roundId)` | bid owner | round OPEN |
| `setVeto(bidId, vetoed: boolean)` | round owner | round OPEN or CLOSED |
| `closeRoundEarly(roundId)` | owner | OPEN → CLOSED |
| `extendRound(roundId, days)` | owner | once, only if not fully subscribed; reopens a CLOSED round |
| `finalizeRound(roundId)` | owner | CLOSED; **one transaction**: run `clear()`, write `Allocation`s, set bids WON/LOST, set `clearingCap`, status FINALIZED |
| `askQuestion(roundId, body)` | INVESTOR | round OPEN or CLOSED; ≤500 chars |
| `answerQuestion(questionId, answer)` | round owner | answer is public to all viewers |

### Route Handlers (read-only, polled)
| Route | Returns |
|---|---|
| `GET /api/rounds/[id]/book` | One poll for everything live: order book (names hidden for anonymous bids except to the founder and the bidder), each bid's state (in the round / partial / outbid / declined / won / lost), demand curve, `impliedCap`, `pctSubscribed`, the Q&A thread, and the viewer's role |

The feed (`/`, `/discover?sector=&sub=&filter=&q=`) is server-rendered straight from Prisma (`lib/rounds.ts` → `listRoundCards` + `filterCards`), so it needs no API route.

### Route protection
Checked in server code, not middleware (Prisma and bcrypt don't run on the edge runtime):
- `app/founder/layout.tsx` → FOUNDER only; `app/investor/layout.tsx` → INVESTOR only (`requireRole` in `lib/session.ts`)
- Every server action re-checks the role and ownership (`assertRole`, `ownedRound`)
- `/`, `/discover`, `/rounds/[id]` → public read; bid form only for signed-in investors; DRAFT rounds visible only to their owner

---

## 6. Folder layout
```
founder_market/
├─ prisma/
│  ├─ schema.prisma
│  └─ seed.ts
├─ lib/
│  ├─ clearing.ts        # pure clear(bids, target, minCheck) → {winners, clearingCap, filled, pct}
│  ├─ clearing.test.ts   # vitest: oversubscribed, undersubscribed, tie, veto, partial < minCheck
│  ├─ round-state.ts     # effectiveStatus(round, now) — lazy close
│  ├─ rounds.ts          # feed cards, filters, round detail, getBook()
│  ├─ book-types.ts      # Book payload type shared with client components
│  ├─ session.ts         # requireRole (pages) / assertRole (actions)
│  ├─ db.ts              # Prisma singleton
│  └─ validators.ts      # zod schemas
├─ auth.ts               # Auth.js v5 config (Credentials, JWT callbacks add role)
├─ components/
│  ├─ HeaderClient.tsx   # search, sector nav, hover mega-menu
│  ├─ RoundCard.tsx      # Kickstarter-style card + compact row
│  ├─ round/             # FundingPanel (bid form + live preview), OrderBook, DemandChart, QA, Tabs, useBook (SWR)
│  └─ founder/           # ListingWizard (6 steps + profile strength), ManageRound
└─ app/
   ├─ actions/           # auth.ts, founder.ts, investor.ts
   ├─ api/rounds/[id]/book
   ├─ login, signup
   ├─ page.tsx           # home: featured, shelves
   ├─ discover/          # filtered grid
   ├─ rounds/[id]/
   ├─ founder/           # dashboard, new (wizard), rounds/[id] (manage)
   └─ investor/          # bids, portfolio, profile
```

## 7. Env
```
DATABASE_URL="file:./dev.db"
AUTH_SECRET="<openssl rand -base64 32>"
```

## 8. Build order
1. `lib/clearing.ts` + tests (the core logic)
2. Prisma schema + seed (seed full profiles: team, traction, Q&A)
3. Auth (signup/signin, role in JWT, layout guards)
4. Founder profile wizard: company → team → traction → round terms → publish (blocked until required fields are filled)
5. Round page: profile (team first) + order book + demand chart + bid form + Q&A, polling
6. Founder manage: veto, close, finalize → allocation table
7. Investor dashboard
8. Polish + demo script run-through

## 9. Out of scope (state in pitch)
Reg D 506(c) accredited-investor verification, KYC, money movement/escrow, signed SAFEs. Bids are non-binding.
