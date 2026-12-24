import { requireRole } from "@/lib/session";
import { ListingWizard } from "@/components/founder/ListingWizard";

export const metadata = { title: "List your round · Founder Market" };

export default async function NewListing() {
  const user = await requireRole("FOUNDER", "/founder/new");
  return <ListingWizard founderName={user.name ?? ""} />;
}
