import type { SupabaseClient } from "@supabase/supabase-js";

/** Bildirim zamanlayıcısı her çalıştığında "son çalışma" zamanını yazar. Hata olursa sessizce geçer. */
export async function recordHeartbeat(db: SupabaseClient, result: Record<string, unknown>) {
  try {
    await db.from("hb_cron_heartbeat").upsert({ id: 1, ran_at: new Date().toISOString(), result });
  } catch {
    // tablo yoksa ya da yazılamazsa bildirimler etkilenmesin
  }
}
