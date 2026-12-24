import { createAdminClient } from "@/lib/supabase/admin";
import { getUser } from "@/lib/supabase/server";
import { istanbulParts } from "@/lib/time";

export const dynamic = "force-dynamic";

/**
 * "Verilerimi indir": HEREBEE'nin senin hakkında tuttuğu her şey, tek bir JSON dosyası olarak.
 * Sadece giriş yapan kişinin kendi kayıtları okunur. Şifre, kurtarma kodu özeti ve bildirim anahtarları dosyaya girmez.
 */
export async function GET() {
  const { user } = await getUser();
  if (!user) return new Response("Önce giriş yap.", { status: 401 });
  const d = createAdminClient();
  const mine = async (table: string, select = "*") => {
    const { data, error } = await d.from(table).select(select).eq("user_id", user.id).limit(10000);
    return error ? [] : (data ?? []);
  };

  const meta = { ...(user.user_metadata ?? {}) } as Record<string, unknown>;
  // Güvenlik bilgileri dosyaya yazılmaz
  for (const k of Object.keys(meta)) if (/recovery|hash|secret|token/i.test(k)) delete meta[k];

  const [courses, attendance, events, posts, likes, votes, subs, seats, gapMessages, blocks] = await Promise.all([
    mine("hb_courses", "*, hb_slots(*)"),
    mine("hb_attendance"),
    mine("hb_events"),
    mine("hb_posts"),
    mine("hb_post_likes", "post_id,created_at"),
    mine("hb_poll_votes", "post_id,option,created_at"),
    mine("hb_push_subscriptions", "user_agent,created_at"),
    mine("hb_gap_members", "joined_at,left_at,hb_gap_tables(activity,place,starts_at,ends_at)"),
    mine("hb_gap_messages", "body,created_at"),
    mine("hb_blocks", "blocked_username,created_at"),
  ]);

  const out = {
    aciklama:
      "HEREBEE'nin senin hakkında tuttuğu veriler. Şifren ve kurtarma kodun burada yok; onlar yalnızca şifrelenmiş özet olarak tutulur.",
    olusturulma: new Date().toISOString(),
    hesap: {
      kullanici_adi: meta.username ?? null,
      kayit_tarihi: user.created_at,
      son_giris: user.last_sign_in_at ?? null,
      profil_ve_tercihler: meta,
    },
    dersler: courses,
    yoklama_kayitlari: attendance,
    takvim: events,
    kampus_gonderileri: posts,
    kampus_begenilerin: likes,
    kampus_anket_oylarin: votes,
    bosluk_masalarin: seats,
    bosluk_mesajlarin: gapMessages,
    engellediklerin: blocks,
    bildirim_cihazlari: subs,
  };

  return new Response(JSON.stringify(out, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="herebee-verilerim-${istanbulParts().date}.json"`,
      "cache-control": "no-store",
    },
  });
}
