import { NextResponse } from "next/server";
import { loadRoom } from "@/lib/bosluk";
import { getUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** Masa sohbeti: masa ekranı açıkken birkaç saniyede bir okunur. Masada oturmayan 404 alır. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const headers = { "cache-control": "no-store" };
  const { user } = await getUser();
  if (!user) return NextResponse.json({ error: "oturum" }, { status: 401, headers });
  const room = await loadRoom(user.id, (await params).id).catch(() => undefined);
  if (room === undefined) return NextResponse.json({ error: "hata" }, { status: 500, headers });
  if (!room) return NextResponse.json({ error: "masa kapandı" }, { status: 404, headers });
  return NextResponse.json({ members: room.members, messages: room.messages }, { headers });
}
