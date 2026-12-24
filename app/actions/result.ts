import { ZodError } from "zod";
import { ActionError } from "@/lib/session";
import { firstError } from "@/lib/validators";

export type ActionResult<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };

/** Turns thrown ActionError / ZodError into a typed result for the client. */
export async function run<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (e) {
    if (e instanceof ActionError) return { ok: false, error: e.message };
    if (e instanceof ZodError) return { ok: false, error: firstError(e) };
    console.error(e);
    return { ok: false, error: "Something went wrong. Try again." };
  }
}
