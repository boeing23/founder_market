"use server";

import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";
import { signIn, signOut } from "@/auth";
import { prisma } from "@/lib/db";
import { firstError, signupSchema } from "@/lib/validators";

export type FormState = { error?: string } | undefined;

const safeNext = (v: FormDataEntryValue | null) => {
  const s = typeof v === "string" ? v : "";
  return s.startsWith("/") && !s.startsWith("//") ? s : null;
};

export async function loginAction(_: FormState, fd: FormData): Promise<FormState> {
  try {
    await signIn("credentials", {
      email: fd.get("email"),
      password: fd.get("password"),
      redirectTo: safeNext(fd.get("next")) ?? "/",
    });
  } catch (e) {
    if (e instanceof AuthError) return { error: "Wrong email or password" };
    throw e; // NEXT_REDIRECT
  }
}

export async function signupAction(_: FormState, fd: FormData): Promise<FormState> {
  const parsed = signupSchema.safeParse({
    name: fd.get("name"),
    email: fd.get("email"),
    password: fd.get("password"),
    role: fd.get("role"),
    firm: fd.get("firm") ?? undefined,
  });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const { name, email, password, role, firm } = parsed.data;

  if (await prisma.user.findUnique({ where: { email } })) return { error: "An account with this email already exists" };

  await prisma.user.create({
    data: { name, email, role, firm: role === "INVESTOR" ? firm : null, passwordHash: await bcrypt.hash(password, 10) },
  });

  try {
    await signIn("credentials", { email, password, redirectTo: role === "FOUNDER" ? "/founder/new" : "/investor" });
  } catch (e) {
    if (e instanceof AuthError) return { error: "Account created, but sign-in failed. Try logging in." };
    throw e;
  }
}

export async function logoutAction() {
  await signOut({ redirectTo: "/" });
}
