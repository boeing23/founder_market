import { NextResponse } from "next/server";
import { currentUser } from "@/lib/session";
import { getBook } from "@/lib/rounds";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await currentUser();
  const book = await getBook(id, user ? { id: user.id, role: user.role } : null);
  if (!book) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(book, { headers: { "Cache-Control": "no-store" } });
}
