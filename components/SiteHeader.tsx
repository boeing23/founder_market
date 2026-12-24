import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { listRoundCards } from "@/lib/rounds";
import { SECTORS } from "@/lib/constants";
import { HeaderClient, type Featured } from "./HeaderClient";

export async function SiteHeader() {
  const [user, cards] = await Promise.all([currentUser(), listRoundCards()]);

  const featured: Record<string, Featured | null> = {};
  for (const s of SECTORS) {
    const pick = cards
      .filter((c) => c.startup.sector === s.slug)
      .sort((a, b) => Number(b.status === "OPEN") - Number(a.status === "OPEN") || b.pctSubscribed - a.pctSubscribed)[0];
    featured[s.slug] = pick
      ? {
          id: pick.id,
          startupId: pick.startup.id,
          name: pick.startup.name,
          oneLiner: pick.startup.oneLiner,
          sector: pick.startup.sector,
          founderName: pick.founderName,
          founderAvatar: pick.founderAvatar,
          coverUrl: pick.startup.coverUrl,
          status: pick.status,
          closesAt: pick.closesAt?.toISOString() ?? null,
          pctSubscribed: pick.pctSubscribed,
          raised: pick.raised,
          impliedCap: pick.impliedCap,
        }
      : null;
  }

  const avatarUrl = user ? (await prisma.user.findUnique({ where: { id: user.id }, select: { avatarUrl: true } }))?.avatarUrl ?? null : null;
  return <HeaderClient user={user ? { name: user.name ?? "", role: user.role, avatarUrl } : null} featured={featured} />;
}
