"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { clear } from "@/lib/clearing";
import { effectiveStatus } from "@/lib/round-state";
import { ActionError, assertRole } from "@/lib/session";
import { answerSchema, listingSchema, type ListingInput } from "@/lib/validators";
import { run } from "./result";

const DAY = 86_400_000;

async function ownedRound(roundId: string, userId: string) {
  const round = await prisma.round.findUnique({ where: { id: roundId }, include: { startup: { select: { founderId: true } } } });
  if (!round || round.startup.founderId !== userId) throw new ActionError("Round not found");
  return { ...round, effective: effectiveStatus(round) };
}

function refresh(roundId: string) {
  revalidatePath(`/rounds/${roundId}`);
  revalidatePath(`/founder/rounds/${roundId}`);
  revalidatePath("/founder");
  revalidatePath("/");
}

export async function createListing(input: ListingInput) {
  return run(async () => {
    const user = await assertRole("FOUNDER");
    const { company, team, metrics, round, publish } = listingSchema.parse(input);
    const { durationDays, ...terms } = round;
    const now = new Date();

    const created = await prisma.startup.create({
      data: {
        ...company,
        founderId: user.id,
        team: { create: team.map((m, i) => ({ ...m, order: i, userId: i === 0 ? user.id : null })) },
        metrics: {
          create: metrics.map((m, i) => ({ ...m, source: "SELF", pinned: m.pinned || (i === 0 && !metrics.some((x) => x.pinned)) })),
        },
        rounds: {
          create: {
            ...terms,
            status: publish ? "OPEN" : "DRAFT",
            opensAt: publish ? now : null,
            closesAt: publish ? new Date(now.getTime() + durationDays * DAY) : null,
          },
        },
      },
      include: { rounds: { select: { id: true } } },
    });
    if (team[0]?.photoUrl) await prisma.user.update({ where: { id: user.id }, data: { avatarUrl: team[0].photoUrl } });
    revalidatePath("/");
    revalidatePath("/founder");
    return { roundId: created.rounds[0]!.id };
  });
}

export async function publishRound(roundId: string, durationDays: number) {
  return run(async () => {
    const user = await assertRole("FOUNDER");
    const round = await ownedRound(roundId, user.id);
    if (round.status !== "DRAFT") throw new ActionError("Round is already published");
    const days = Math.min(14, Math.max(1, Math.floor(durationDays)));
    const now = new Date();
    await prisma.round.update({
      where: { id: roundId },
      data: { status: "OPEN", opensAt: now, closesAt: new Date(now.getTime() + days * DAY) },
    });
    refresh(roundId);
  });
}

export async function closeRoundEarly(roundId: string) {
  return run(async () => {
    const user = await assertRole("FOUNDER");
    const round = await ownedRound(roundId, user.id);
    if (round.effective !== "OPEN") throw new ActionError("Only open rounds can be closed");
    await prisma.round.update({ where: { id: roundId }, data: { status: "CLOSED", closesAt: new Date() } });
    refresh(roundId);
  });
}

export async function extendRound(roundId: string, days: number) {
  return run(async () => {
    const user = await assertRole("FOUNDER");
    const round = await ownedRound(roundId, user.id);
    if (round.effective !== "CLOSED" && round.effective !== "OPEN") throw new ActionError("This round can't be extended");
    if (round.extended) throw new ActionError("A round can only be extended once");
    const bids = await prisma.bid.findMany({ where: { roundId, status: "ACTIVE" } });
    if (clear(bids, round.targetAmount, round.minCheck).oversubscribed) throw new ActionError("Round is already fully subscribed");
    const from = Math.max(Date.now(), round.closesAt?.getTime() ?? Date.now());
    const d = Math.min(7, Math.max(1, Math.floor(days)));
    await prisma.round.update({
      where: { id: roundId },
      data: { status: "OPEN", extended: true, closesAt: new Date(from + d * DAY) },
    });
    refresh(roundId);
  });
}

export async function setVeto(bidId: string, vetoed: boolean) {
  return run(async () => {
    const user = await assertRole("FOUNDER");
    const bid = await prisma.bid.findUnique({ where: { id: bidId } });
    if (!bid) throw new ActionError("Bid not found");
    const round = await ownedRound(bid.roundId, user.id);
    if (round.effective !== "OPEN" && round.effective !== "CLOSED") throw new ActionError("Round is already finalized");
    const from = vetoed ? "ACTIVE" : "VETOED";
    if (bid.status !== from) throw new ActionError(vetoed ? "Only active bids can be declined" : "Bid is not declined");
    await prisma.bid.update({ where: { id: bidId }, data: { status: vetoed ? "VETOED" : "ACTIVE" } });
    refresh(bid.roundId);
  });
}

export async function finalizeRound(roundId: string) {
  return run(async () => {
    const user = await assertRole("FOUNDER");
    await ownedRound(roundId, user.id);

    const result = await prisma.$transaction(async (tx) => {
      const round = await tx.round.findUniqueOrThrow({ where: { id: roundId }, include: { bids: true } });
      if (effectiveStatus(round) !== "CLOSED") throw new ActionError("Close the round before finalizing");
      const active = round.bids.filter((b) => b.status === "ACTIVE");
      const r = clear(active, round.targetAmount, round.minCheck);
      if (!r.winners.length || r.clearingCap == null) throw new ActionError("No bids to accept. Extend the round instead.");

      await tx.allocation.createMany({
        data: r.winners.map((w) => ({ roundId, investorId: w.investorId, amount: w.filled, clearingCap: r.clearingCap! })),
      });
      await tx.bid.updateMany({ where: { id: { in: r.winners.map((w) => w.bidId) } }, data: { status: "WON" } });
      if (r.loserBidIds.length) await tx.bid.updateMany({ where: { id: { in: r.loserBidIds } }, data: { status: "LOST" } });
      await tx.round.update({ where: { id: roundId }, data: { status: "FINALIZED", clearingCap: r.clearingCap } });
      return { raised: r.totalFilled, clearingCap: r.clearingCap, investors: r.winners.length };
    });
    refresh(roundId);
    revalidatePath("/investor");
    return result;
  });
}

export async function answerQuestion(questionId: string, answer: string) {
  return run(async () => {
    const user = await assertRole("FOUNDER");
    const q = await prisma.question.findUnique({ where: { id: questionId } });
    if (!q) throw new ActionError("Question not found");
    await ownedRound(q.roundId, user.id);
    const parsed = answerSchema.parse({ answer });
    await prisma.question.update({ where: { id: questionId }, data: { answer: parsed.answer, answeredAt: new Date() } });
    refresh(q.roundId);
  });
}
