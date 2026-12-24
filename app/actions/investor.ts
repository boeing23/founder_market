"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { effectiveStatus } from "@/lib/round-state";
import { money } from "@/lib/format";
import { ActionError, assertRole } from "@/lib/session";
import { bidSchema, investorProfileSchema, questionSchema } from "@/lib/validators";
import { run } from "./result";

async function openRound(roundId: string) {
  const round = await prisma.round.findUnique({ where: { id: roundId } });
  if (!round) throw new ActionError("Round not found");
  return { ...round, effective: effectiveStatus(round) };
}

function refresh(roundId: string) {
  revalidatePath(`/rounds/${roundId}`);
  revalidatePath(`/founder/rounds/${roundId}`);
  revalidatePath("/investor");
  revalidatePath("/");
}

export async function placeBid(roundId: string, input: { amount: number; cap: number; note?: string; anonymous: boolean }) {
  return run(async () => {
    const user = await assertRole("INVESTOR");
    const round = await openRound(roundId);
    if (round.effective !== "OPEN") throw new ActionError("This round is no longer taking bids");
    const bid = bidSchema.parse(input);
    if (bid.amount < round.minCheck) throw new ActionError(`Minimum check is ${money(round.minCheck)}`);
    if (bid.amount > round.targetAmount) throw new ActionError(`A single bid can't exceed the ${money(round.targetAmount)} target`);
    if (bid.cap < round.floorCap) throw new ActionError(`The founder's floor cap is ${money(round.floorCap)}`);

    const existing = await prisma.bid.findUnique({ where: { roundId_investorId: { roundId, investorId: user.id } } });
    if (existing?.status === "VETOED") throw new ActionError("The founder has declined to include you in this round");

    const termsChanged = !existing || existing.amount !== bid.amount || existing.cap !== bid.cap || existing.status !== "ACTIVE";
    await prisma.bid.upsert({
      where: { roundId_investorId: { roundId, investorId: user.id } },
      create: { roundId, investorId: user.id, ...bid },
      // Changing terms resets queue position for cap ties.
      update: { ...bid, status: "ACTIVE", ...(termsChanged ? { createdAt: new Date() } : {}) },
    });
    refresh(roundId);
  });
}

export async function withdrawBid(roundId: string) {
  return run(async () => {
    const user = await assertRole("INVESTOR");
    const round = await openRound(roundId);
    if (round.effective !== "OPEN") throw new ActionError("Bids can only be withdrawn while the round is open");
    const existing = await prisma.bid.findUnique({ where: { roundId_investorId: { roundId, investorId: user.id } } });
    if (!existing || existing.status !== "ACTIVE") throw new ActionError("You have no active bid here");
    await prisma.bid.update({ where: { id: existing.id }, data: { status: "WITHDRAWN" } });
    refresh(roundId);
  });
}

export async function askQuestion(roundId: string, body: string) {
  return run(async () => {
    const user = await assertRole("INVESTOR");
    const round = await openRound(roundId);
    if (round.effective !== "OPEN" && round.effective !== "CLOSED") throw new ActionError("Q&A is closed for this round");
    const parsed = questionSchema.parse({ body });
    await prisma.question.create({ data: { roundId, askerId: user.id, body: parsed.body } });
    refresh(roundId);
  });
}

export async function updateInvestorProfile(input: Record<string, unknown>) {
  return run(async () => {
    const user = await assertRole("INVESTOR");
    const data = investorProfileSchema.parse(input);
    if (data.checkMin != null && data.checkMax != null && data.checkMin > data.checkMax)
      throw new ActionError("Min check can't exceed max check");
    await prisma.user.update({
      where: { id: user.id },
      data: {
        name: data.name,
        firm: data.firm ?? null,
        headline: data.headline ?? null,
        location: data.location ?? null,
        linkedinUrl: data.linkedinUrl ?? null,
        checkMin: data.checkMin ?? null,
        checkMax: data.checkMax ?? null,
        sectors: data.sectors ?? null,
        thesis: data.thesis ?? null,
      },
    });
    revalidatePath("/investor");
  });
}
