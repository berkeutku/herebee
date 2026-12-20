import "server-only";
import { createAdminClient } from "./supabase/admin";
import { istanbulParts, shiftDate } from "./time";

// Yönetici istatistikleri: yalnızca moderatörler görür. Tüm sayılar sunucuda, service role ile hesaplanır.

type Row = { username: string; university: string; department: string; created_at: string; invited_by: string };

const iso = (d: Date) => d.toISOString();

export async function loadStats() {
  const db = createAdminClient();
  const now = Date.now();
  const today = istanbulParts().date;
  const dayStart = `${today}T00:00:00+03:00`;

  // Tüm hesaplar (sayfa sayfa)
  const users: Row[] = [];
  for (let page = 1; page < 50; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) break;
    for (const u of data.users) {
      const m = (u.user_metadata ?? {}) as Record<string, unknown>;
      users.push({
        username: String(m.username ?? "?"),
        university: String(m.university ?? "").trim() || "Seçilmemiş",
        department: String(m.department ?? "").trim() || "Seçilmemiş",
        created_at: u.created_at,
        invited_by: String(m.invited_by ?? ""),
      });
    }
    if (data.users.length < 1000) break;
  }

  const since = (ms: number) => iso(new Date(now - ms));
  const n = (r: { count: number | null; error: unknown }) => (r.error ? null : (r.count ?? 0));
  const uniq = (r: { data: { user_id: string }[] | null; error: unknown }) =>
    r.error ? null : new Set((r.data ?? []).map((x) => x.user_id)).size;
  const head = { count: "exact" as const, head: true };

  const [online5, active24, active7, attendToday, pushUsers, postsToday, postsAll, events] = await Promise.all([
    db
      .from("hb_presence")
      .select("user_id", head)
      .gte("seen_at", since(5 * 60_000))
      .then(n),
    db.from("hb_presence").select("user_id", head).gte("seen_at", since(86400_000)).then(n),
    db
      .from("hb_presence")
      .select("user_id", head)
      .gte("seen_at", since(7 * 86400_000))
      .then(n),
    db.from("hb_attendance").select("user_id").gte("answered_at", dayStart).limit(100000).then(uniq),
    db.from("hb_push_subscriptions").select("user_id").limit(100000).then(uniq),
    db.from("hb_posts").select("id", head).gte("created_at", dayStart).then(n),
    db.from("hb_posts").select("id", head).then(n),
    db.from("hb_events").select("id", head).then(n),
  ]);

  // Son 14 gün kayıt
  const days: { date: string; n: number }[] = [];
  for (let i = 13; i >= 0; i--) days.push({ date: shiftDate(today, -i).date, n: 0 });
  for (const u of users) {
    const d = istanbulParts(new Date(u.created_at)).date;
    const slot = days.find((x) => x.date === d);
    if (slot) slot.n++;
  }

  const top = (key: "university" | "department") => {
    const m = new Map<string, number>();
    for (const u of users) m.set(u[key], (m.get(u[key]) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  };

  // Davet bağlantısıyla gelenler ve en çok getirenler
  const invited = users.filter((u) => u.invited_by);
  const inviters = new Map<string, number>();
  for (const u of invited) inviters.set("@" + u.invited_by, (inviters.get("@" + u.invited_by) ?? 0) + 1);

  return {
    total: users.length,
    invited: invited.length,
    invitedWeek: invited.filter((u) => now - Date.parse(u.created_at) < 7 * 86400_000).length,
    topInviters: [...inviters.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8),
    today: days[days.length - 1].n,
    week: days.slice(-7).reduce((n, d) => n + d.n, 0),
    online5,
    active24,
    active7,
    attendToday,
    pushUsers,
    postsToday,
    postsAll,
    events,
    days,
    universities: top("university"),
    departments: top("department"),
    recent: [...users].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 12),
  };
}

/** Tanıtım sayfası için herkese açık, kişisel bilgi içermeyen toplu sayılar. */
export async function loadPublicStats() {
  const db = createAdminClient();
  let total = 0;
  const universities = new Set<string>();
  const departments = new Set<string>();
  for (let page = 1; page < 50; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) break;
    for (const u of data.users) {
      const m = (u.user_metadata ?? {}) as Record<string, unknown>;
      total++;
      const uni = String(m.university ?? "").trim();
      const dept = String(m.department ?? "").trim();
      if (uni) universities.add(uni);
      if (uni && dept) departments.add(`${uni}|${dept}`);
    }
    if (data.users.length < 1000) break;
  }
  const since = new Date(Date.now() - 7 * 86400_000).toISOString();
  const active7 = await db
    .from("hb_presence")
    .select("user_id", { count: "exact", head: true })
    .gte("seen_at", since)
    .then((r) => (r.error ? null : (r.count ?? 0)));
  return { total, universities: universities.size, departments: departments.size, active7 };
}
