import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { SignupForm } from "@/components/AuthForms";

export const metadata = { title: "Sign up · Founder Market" };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  const { role } = await searchParams;
  const user = await currentUser();
  if (user) redirect(user.role === "FOUNDER" ? "/founder/new" : "/investor");
  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <h1 className="text-3xl font-bold tracking-tight">Join Founder Market</h1>
      <p className="mt-1 text-muted">No warm intro needed.</p>
      <div className="mt-8">
        <SignupForm defaultRole={role === "INVESTOR" ? "INVESTOR" : "FOUNDER"} />
      </div>
    </div>
  );
}
