import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { createAdminClient } from "./supabase/admin";

// Sahte hesap koruması (ücretsiz): aynı internet bağlantısından kısa sürede açılan hesapları sınırlar.
// IP adresi asla açık halde saklanmaz; yalnızca geri çevrilemeyen bir özeti tutulur ve 2 gün sonra silinir.
//
// Sınırlar bilerek geniş tutuldu: kampüs Wi-Fi'ında yüzlerce öğrenci aynı IP'den çıkar.
// Bir sunumda 100 kişinin birkaç dakikada kaydolması engellenmez, ama bir betiğin binlerce hesap açması engellenir.
const LIMITS = [
  { minutes: 10, max: 120, perIp: true },
  { minutes: 24 * 60, max: 400, perIp: true },
  { minutes: 60, max: 600, perIp: false }, // tüm site için genel tavan
];

const TOO_MANY = "Bu bağlantıdan çok fazla hesap açıldı, Bee. Biraz sonra tekrar dene.";
const BUSY = "Şu an çok yoğunuz, Bee. Birkaç dakika sonra tekrar dene.";

async function ipHash() {
  const h = await headers();
  const ip = (h.get("x-forwarded-for")?.split(",")[0] || h.get("x-real-ip") || "bilinmiyor").trim();
  const salt = process.env.SUPABASE_SERVICE_ROLE_KEY?.slice(-24) ?? "herebee";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

/** Kayda izin var mı? Varsa null, yoksa kullanıcıya gösterilecek mesaj. Tablo yoksa kontrol atlanır. */
export async function signupBlocked(): Promise<string | null> {
  const db = createAdminClient();
  const ip = await ipHash();
  for (const l of LIMITS) {
    const since = new Date(Date.now() - l.minutes * 60_000).toISOString();
    let q = db.from("hb_signup_log").select("id", { count: "exact", head: true }).gte("created_at", since);
    if (l.perIp) q = q.eq("ip_hash", ip);
    const { count, error } = await q;
    if (error) return null; // tablo yoksa ya da okunamazsa kayıt engellenmez
    if ((count ?? 0) >= l.max) return l.perIp ? TOO_MANY : BUSY;
  }
  return null;
}

/** Başarılı kaydı not eder ve 2 günden eski kayıtları temizler. */
export async function recordSignup() {
  try {
    const db = createAdminClient();
    await db.from("hb_signup_log").insert({ ip_hash: await ipHash() });
    await db
      .from("hb_signup_log")
      .delete()
      .lt("created_at", new Date(Date.now() - 2 * 864e5).toISOString());
  } catch {
    // not edilemezse kayıt yine tamamlanmış sayılır
  }
}

/** Form tuzakları: botların doldurduğu gizli alan ve insanüstü hız */
export function botCheck(formData: FormData): string | null {
  if (String(formData.get("website") ?? "").trim()) return "Bir şeyler ters gitti, Bee. Sayfayı yenileyip tekrar dene.";
  const started = Number(formData.get("started") ?? 0);
  if (started > 0 && Date.now() - started < 2500) return "Biraz fazla hızlıydın, Bee. Bir saniye bekleyip tekrar dene.";
  return null;
}
