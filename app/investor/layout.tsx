import { requireRole } from "@/lib/session";

export default async function InvestorLayout({ children }: { children: React.ReactNode }) {
  await requireRole("INVESTOR", "/investor");
  return <>{children}</>;
}
