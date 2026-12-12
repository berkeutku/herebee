import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

// Her istekte yeniden kontrol et (önbelleğe alma)
export const dynamic = "force-dynamic";

// Zamanlayıcı her dakika çalışır; bu kadar dakikadır çalışmadıysa sorun var demektir
const LIMIT_MIN = 5;

/**
 * Durum kontrolü: UptimeRobot gibi ücretsiz bir izleme servisi bu adresi birkaç dakikada bir açar.
 * Bildirim zamanlayıcısı son 5 dakikada çalıştıysa 200, çalışmadıysa 503 döner ve servis e-posta atar.
 * Kişisel veri döndürmez.
 */
export async function GET() {
  const headers = { "cache-control": "no-store" };
  try {
    const db = createAdminClient();
    const { data, error } = await db.from("hb_cron_heartbeat").select("ran_at").eq("id", 1).maybeSingle();
    if (error)
      return NextResponse.json({ durum: "hata", neden: "kayit okunamadi", kod: error.code ?? null }, { status: 503, headers });
    if (!data) return NextResponse.json({ durum: "bekleniyor", neden: "zamanlayici henuz hic calismadi" }, { status: 503, headers });

    const minutes = Math.floor((Date.now() - new Date(data.ran_at).getTime()) / 60000);
    const ok = minutes <= LIMIT_MIN;
    return NextResponse.json(
      { durum: ok ? "calisiyor" : "durdu", son_calisma: data.ran_at, dakika_once: minutes },
      { status: ok ? 200 : 503, headers },
    );
  } catch {
    return NextResponse.json({ durum: "hata", neden: "veritabanina ulasilamadi" }, { status: 503, headers });
  }
}
