# Founder Market

**Stop chasing warm intros. Post your round, let VCs compete for it.**

SF founders list their first (pre-seed) round. Investors bid in the open with a check size and a valuation cap. When the round closes, a uniform-price auction fills it from the highest cap down. Everyone in the round gets the same cap, and the founder can decline any investor.

Hackathon prototype. Bids are non-binding; no money moves.

## Run it

```bash
npm install
cp .env.example .env          # then set AUTH_SECRET: openssl rand -base64 32
npm run db:reset              # create SQLite db + load demo data
npm run dev                   # http://localhost:3000
```

Demo logins (password `demo1234`):

| Role | Email | What's there |
|---|---|---|
| Founder | `maya@demo.co` | Shelterlink: open, ~135% subscribed, an unanswered investor question |
| Investor | `alex@demo.co` | Bids on 3 rounds, one funded allocation (Ampwise) |

Other seeded accounts: founders `luis@`, `ava@`, `raj@`, `grace@`, `tomas@`, `ben@`, `kai@`; investors `priya@`, `sam@`, `elena@`, `jordan@`, `chris@` (all `@demo.co`).

Run `npm run db:reset` any time to restore the demo data.

## 3-minute demo

1. **Home → hover "Civic"**: mega-menu with filters and a featured round.
2. **Open Shelterlink**: pitch, team, traction, deal terms, live order book with the demand curve.
3. **Log in as `alex@demo.co`**: enter $100k at an $11M cap. The panel previews *"If the round closed now: you're in…"*. Place the bid and watch it land on the book.
4. **Log in as `maya@demo.co` → My rounds → Shelterlink**: see every bidder (anonymous ones included), answer the question, decline an investor, then **Close bidding → Finalize**: *"You raised $500k at a $XM cap."*
5. **Sign up as a new founder**: the 6-step profile builder with a profile-strength meter, then publish.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server (Turbopack) |
| `npm test` | Clearing-algorithm unit tests (vitest) |
| `npm run build` | Production build + type check |
| `npm run db:reset` | Sync schema and reload demo data (wipes the local dev db) |

## How it works

See [DESIGN.md](DESIGN.md) for the product rules, what a VC needs from a founder profile, the data model, and the API. The core auction logic is one pure function in [lib/clearing.ts](lib/clearing.ts). It powers both the live "implied cap" and the final result, so the two can't disagree.

Demo images live in `public/seed/`, so the demo works offline. Covers are free-to-use [Unsplash](https://unsplash.com) photos; headshots are [randomuser.me](https://randomuser.me) placeholders. All companies and people are fictional. Founders can set their own cover and photo URLs in the profile builder; without one, the app generates a gradient cover and an initials avatar.

Stack: Next.js 15 (App Router), React 19, Tailwind 4, Prisma 6 + SQLite, Auth.js v5 (credentials + JWT), SWR polling, zod.
