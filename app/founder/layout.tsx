import { requireRole } from "@/lib/session";

export default async function FounderLayout({ children }: { children: React.ReactNode }) {
  await requireRole("FOUNDER", "/founder");
  return <>{children}</>;
}
