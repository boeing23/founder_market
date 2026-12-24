import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { LoginForm } from "@/components/AuthForms";

export const metadata = { title: "Log in · Founder Market" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next: raw } = await searchParams;
  const next = raw?.startsWith("/") && !raw.startsWith("//") ? raw : undefined;
  if (await currentUser()) redirect(next ?? "/");
  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <h1 className="text-3xl font-bold tracking-tight">Log in</h1>
      <p className="mt-1 text-muted">Founders manage their rounds. Investors bid.</p>
      <div className="mt-8">
        <LoginForm next={next} />
      </div>
    </div>
  );
}
