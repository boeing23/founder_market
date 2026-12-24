import { redirect } from "next/navigation";
import { auth } from "@/auth";
import type { Role } from "./constants";

export async function currentUser() {
  const session = await auth();
  return session?.user ?? null;
}

/** For pages: redirect to login (or home) when the role doesn't match. */
export async function requireRole(role: Role, next?: string) {
  const user = await currentUser();
  if (!user) redirect(`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`);
  if (user.role !== role) redirect("/");
  return user;
}

export class ActionError extends Error {}

/** For server actions: throw instead of redirecting. */
export async function assertRole(role: Role) {
  const user = await currentUser();
  if (!user) throw new ActionError("Please log in first");
  if (user.role !== role) throw new ActionError(role === "INVESTOR" ? "Only investors can do this" : "Only founders can do this");
  return user;
}
