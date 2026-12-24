import "server-only";
import { loadCourses } from "./data";
import { clock, MIN_OVERLAP, todayGaps, type Gap } from "./gaps";
import { db, type Viewer } from "./kampus";
import { activePause, readPauses } from "./pause";
import { getUser } from "./supabase/server";
import { istanbulParts } from "./time";

// BOŞLUK: aynı üniversitede, aynı saatte boş olanlar için geçici masalar.
// Kimin boş olduğu gösterilmez, yalnızca sayı. Adlar ancak aynı masada görünür. Tüm okuma ve yazma sunucuda.

/** Bu kadar farklı kişi şikâyet ederse, moderatör bakana kadar masa açamaz ve masaya oturamaz */
export const BAR_AT = 2;

export type OpenTable = {
  id: string;
  activity: string;
  place: string;
  seats: number;
  taken: number;
  from: number;
  to: number;
};
export type Member = { id: string; username: string };
export type Message = { id: number; userId: string; username: string; body: string; at: string };
export type MyTable = {
  id: string;
  activity: string;
  place: string;
  seats: number;
  from: number;
  to: number;
  endsAt: string;
};

type TableRow = {
  id: string;
  university: string;
  activity: string;
  place: string;
  seats: number;
  starts_at: string;
  ends_at: string;
};
type MemberRow = { user_id: string; username: string; left_at: string | null };

const T = "id,university,activity,place,seats,starts_at,ends_at";
const mins = (iso: string) => istanbulParts(new Date(iso)).minutes;
const fail = (e: { code?: string; message: string } | null) => {
  if (!e) return;
  throw new Error(["42P01", "PGRST200", "PGRST202", "PGRST205"].includes(e.code ?? "") ? "BOSLUK_SQL" : e.message);
};

/** Dakikayı bugünün İstanbul saatine çevir */
export const atMinute = (date: string, m: number) => `${date}T${clock(m).replace(".", ":")}:00+03:00`;

/** Giriş yapanın bugünkü boşlukları (ara verdiyse yok) */
export async function myGaps(): Promise<Gap[]> {
  const { supabase, user } = await getUser();
  if (!user) return [];
  const now = istanbulParts();
  if (activePause(readPauses(user.user_metadata), now.date)) return [];
  const [courses, off] = await Promise.all([
    loadCourses(supabase),
    supabase.from("hb_attendance").select("slot_id").eq("class_date", now.date).eq("status", "cancelled"),
  ]);
  return todayGaps(courses, now, new Set((off.data ?? []).map((r) => r.slot_id as string)));
}

/** Bu boşlukta aynı okuldan başka kaç kişi boş */
export async function countFree(userId: string, university: string, gap: Gap) {
  const now = istanbulParts();
  const { data, error } = await db().rpc("hb_gap_count", {
    p_user: userId,
    p_university: university,
    p_date: now.date,
    p_from: clock(Math.max(gap.from, Math.min(now.minutes, gap.to - 30))).replace(".", ":"),
    p_to: clock(gap.to).replace(".", ":"),
  });
  fail(error);
  return Number(data ?? 0);
}

const toMine = (t: TableRow): MyTable => ({
  id: t.id,
  activity: t.activity,
  place: t.place,
  seats: t.seats,
  from: mins(t.starts_at),
  to: mins(t.ends_at),
  endsAt: t.ends_at,
});

/** Şu an oturduğun masa */
export async function loadMyTable(userId: string): Promise<MyTable | null> {
  const { data, error } = await db()
    .from("hb_gap_members")
    .select(`left_at,hb_gap_tables!inner(${T})`)
    .eq("user_id", userId)
    .is("left_at", null)
    .gt("hb_gap_tables.ends_at", new Date().toISOString())
    .limit(1);
  fail(error);
  const t = (data?.[0] as unknown as { hb_gap_tables: TableRow } | undefined)?.hb_gap_tables;
  return t ? toMine(t) : null;
}

/** Son 24 saatte aynı masada oturduğun kişiler: buluşmadan sonra da şikâyet edilebilsin */
export async function loadRecentPeople(userId: string): Promise<(Member & { tableId: string })[]> {
  const d = db();
  const { data } = await d.from("hb_gap_members").select("table_id,joined_at,left_at").eq("user_id", userId).limit(50);
  const my = new Map((data ?? []).map((r) => [r.table_id as string, r]));
  const ids = [...my.keys()];
  if (ids.length === 0) return [];
  const [{ data: ppl }, { data: blocks }] = await Promise.all([
    d
      .from("hb_gap_members")
      .select("table_id,user_id,username,joined_at,left_at")
      .in("table_id", ids)
      .neq("user_id", userId)
      .limit(200),
    d.from("hb_blocks").select("blocked_id").eq("user_id", userId),
  ]);
  const seen = new Set((blocks ?? []).map((b) => b.blocked_id as string));
  const out: (Member & { tableId: string })[] = [];
  for (const p of ppl ?? []) {
    // Hiç aynı anda oturmadığın birinin adı görünmez
    const m = my.get(p.table_id as string)!;
    if ((p.left_at && p.left_at < m.joined_at) || (m.left_at && m.left_at < p.joined_at)) continue;
    if (seen.has(p.user_id as string)) continue;
    seen.add(p.user_id as string);
    out.push({ id: p.user_id as string, username: p.username as string, tableId: p.table_id as string });
  }
  return out;
}

export async function loadBlocks(userId: string): Promise<Member[]> {
  const { data } = await db()
    .from("hb_blocks")
    .select("blocked_id,blocked_username")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  return (data ?? []).map((b) => ({ id: b.blocked_id as string, username: b.blocked_username as string }));
}

/** Bu boşluğa uyan, yeri olan masalar. Engelli kişilerin oturduğu masalar listede olmaz. */
export async function loadOpenTables(v: Viewer, gap: Gap): Promise<OpenTable[]> {
  const d = db();
  const now = istanbulParts();
  const [{ data, error }, { data: blocks }] = await Promise.all([
    d
      .from("hb_gap_tables")
      .select(`${T},hb_gap_members(user_id,username,left_at)`)
      .eq("university", v.university)
      .gt("ends_at", new Date().toISOString())
      .order("starts_at")
      .limit(100),
    d.from("hb_blocks").select("user_id,blocked_id").or(`user_id.eq.${v.id},blocked_id.eq.${v.id}`),
  ]);
  fail(error);
  const blocked = new Set((blocks ?? []).flatMap((b) => [b.user_id as string, b.blocked_id as string]));
  blocked.delete(v.id);
  const out: OpenTable[] = [];
  for (const t of (data ?? []) as unknown as (TableRow & { hb_gap_members: MemberRow[] })[]) {
    const active = t.hb_gap_members.filter((m) => !m.left_at);
    if (active.length === 0 || active.length >= t.seats || active.some((m) => blocked.has(m.user_id))) continue;
    if (istanbulParts(new Date(t.ends_at)).date !== now.date) continue;
    const from = mins(t.starts_at);
    const to = mins(t.ends_at);
    if (!overlaps(gap, from, to, now.minutes)) continue;
    out.push({ id: t.id, activity: t.activity, place: t.place, seats: t.seats, taken: active.length, from, to });
  }
  return out;
}

export const overlaps = (g: Gap, from: number, to: number, nowMin: number) =>
  Math.min(g.to, to) - Math.max(g.from, from, nowMin) >= MIN_OVERLAP;

/** Masanın içi: yalnızca o an masada oturan görebilir */
export async function loadRoom(userId: string, tableId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(tableId)) return null;
  const d = db();
  const { data: t, error } = await d
    .from("hb_gap_tables")
    .select(`${T},hb_gap_members(user_id,username,left_at)`)
    .eq("id", tableId)
    .gt("ends_at", new Date().toISOString())
    .maybeSingle();
  fail(error);
  if (!t) return null;
  const row = t as unknown as TableRow & { hb_gap_members: MemberRow[] };
  const active = row.hb_gap_members.filter((m) => !m.left_at);
  if (!active.some((m) => m.user_id === userId)) return null;
  const { data: msgs } = await d
    .from("hb_gap_messages")
    .select("id,user_id,username,body,created_at")
    .eq("table_id", tableId)
    .order("id", { ascending: false })
    .limit(100);
  return {
    table: toMine(row),
    members: active.map((m): Member => ({ id: m.user_id, username: m.username })),
    messages: (msgs ?? []).reverse().map((m): Message => ({
      id: Number(m.id),
      userId: m.user_id as string,
      username: m.username as string,
      body: m.body as string,
      at: m.created_at as string,
    })),
  };
}

/** Yeterince kişi şikâyet ettiyse BOŞLUK moderatör bakana kadar kapalı */
export async function isBarred(userId: string) {
  const { count } = await db()
    .from("hb_gap_reports")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId);
  return (count ?? 0) >= BAR_AT;
}

export type GapReport = {
  id: string;
  user_id: string;
  username: string;
  university: string;
  reason: string;
  evidence: { username: string; body: string }[];
  created_at: string;
};
/** Moderasyon: kapatılmamış BOŞLUK şikâyetleri (tablo yoksa boş) */
export async function loadGapReports(): Promise<GapReport[]> {
  const { data } = await db()
    .from("hb_gap_reports")
    .select("id,user_id,username,university,reason,evidence,created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  return (data ?? []) as GapReport[];
}

/** Bugün ekranındaki kart. Tablolar kurulmadıysa ya da boşluk yoksa null. */
export async function loadGapCard(userId: string, university: string, gaps: Gap[]) {
  if (!university) return null;
  const mine = await loadMyTable(userId);
  if (mine) return { mine, gap: null, count: 0 };
  if (gaps.length === 0) return null;
  return { mine: null, gap: gaps[0], count: await countFree(userId, university, gaps[0]) };
}
