import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getUser } from "@/lib/supabase/server";

/** Uygulama açıkken dakikada bir çağrılır: kullanıcının "son görülme" zamanını yazar (istatistik için). */
export async function POST() {
  const { user } = await getUser();
  if (!user) return new NextResponse(null, { status: 204 });
  // Tablo yoksa (SQL 10 çalışmadıysa) sessizce geç
  await createAdminClient()
    .from("hb_presence")
    .upsert({ user_id: user.id, seen_at: new Date().toISOString() }, { onConflict: "user_id" });
  return new NextResponse(null, { status: 204 });
}
