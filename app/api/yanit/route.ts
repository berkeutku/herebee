import { NextResponse, type NextRequest } from "next/server";
import { verifyAnswerToken } from "@/lib/answer-token";
import { answerReply } from "@/lib/notify";
import { createAdminClient } from "@/lib/supabase/admin";

// Bildirimdeki "Evet, gittim" / "Hayır" butonlarına basılınca telefon buraya cevap gönderir.
export async function POST(request: NextRequest) {
  let body: { token?: string; status?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "geçersiz istek" }, { status: 400 });
  }

  const status = body.status;
  if (status !== "attended" && status !== "missed") {
    return NextResponse.json({ error: "geçersiz cevap" }, { status: 400 });
  }
  const p = body.token ? verifyAnswerToken(body.token) : null;
  if (!p) return NextResponse.json({ error: "geçersiz veya süresi dolmuş bilet" }, { status: 401 });

  const db = createAdminClient();

  // Ders hâlâ bu kullanıcıya ait mi?
  const { data: slot } = await db
    .from("hb_slots")
    .select("id")
    .eq("id", p.s)
    .eq("user_id", p.u)
    .eq("course_id", p.c)
    .maybeSingle();
  if (!slot) return NextResponse.json({ error: "ders bulunamadı" }, { status: 404 });

  const { error } = await db.from("hb_attendance").upsert(
    {
      user_id: p.u,
      course_id: p.c,
      slot_id: p.s,
      class_date: p.d,
      status,
      answered_at: new Date().toISOString(),
    },
    { onConflict: "slot_id,class_date" },
  );
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Cevaba göre HEREBEE mesajı (katılım / başarı serisi / devamsızlık)
  try {
    const reply = await answerReply(db, {
      userId: p.u,
      courseId: p.c,
      slotId: p.s,
      date: p.d,
      status,
    });
    return NextResponse.json({ ok: true, title: reply.title, body: reply.body });
  } catch {
    return NextResponse.json({ ok: true });
  }
}
