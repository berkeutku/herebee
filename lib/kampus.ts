import "server-only";
import { createAdminClient } from "./supabase/admin";
import { getUser } from "./supabase/server";

// Kampüs: aynı üniversiteyi seçmiş öğrencilerin kısa yazı paylaştığı akış.
// Tüm okuma ve yazma sunucuda yapılır; her işlemde gönderinin kullanıcının üniversitesine ait olduğu denetlenir.

export const MAX_LEN = 280;
export const PAGE = 30;
/** Bu kadar şikâyet alan gönderi moderatör bakana kadar gizlenir */
export const HIDE_AT = 3;
/** Art arda iki gönderi arasında en az bu kadar saniye */
export const COOLDOWN_SEC = 20;
/** Bir günde en fazla gönderi + yanıt */
export const DAILY_LIMIT = 40;

export type Post = {
  id: string;
  user_id: string;
  university: string;
  department: string | null;
  username: string;
  body: string;
  parent_id: string | null;
  like_count: number;
  reply_count: number;
  report_count: number;
  hidden: boolean;
  reviewed: boolean;
  created_at: string;
  tag: string | null;
  pinned: boolean;
  poll: Poll | null;
};

export type Poll = { options: string[]; counts: number[] };

/** Gönderi etiketleri: akış bunlara göre süzülebilir */
export const TAGS = [
  { id: "soru", label: "Soru" },
  { id: "kayip-esya", label: "Kayıp eşya" },
  { id: "not", label: "Not paylaşımı" },
  { id: "etkinlik", label: "Etkinlik" },
  { id: "ev", label: "Ev / oda" },
  { id: "al-sat", label: "Al-sat" },
] as const;
export const tagLabel = (id: string | null) => TAGS.find((t) => t.id === id)?.label ?? null;

export type Viewer = {
  id: string;
  username: string;
  university: string;
  department: string | null;
  rulesAccepted: boolean;
  isMod: boolean;
  mutedUntil: string | null; // "kalici" ya da ISO tarih; null: susturulmamış
};

const COLS =
  "id,user_id,university,department,username,body,parent_id,like_count,reply_count,report_count,hidden,reviewed,created_at,tag,pinned,poll";

export const db = () => createAdminClient();

/** Tablolar henüz kurulmadıysa (SQL 09 çalıştırılmadı) */
export const tableMissing = (e: { code?: string; message?: string } | null) =>
  !!e && (e.code === "42P01" || e.code === "PGRST205" || /hb_posts|hb_mutes|hb_moderators/.test(e.message ?? ""));

/** Giriş yapan kullanıcı Kampüs açısından: üniversitesi, moderatör mü, susturulmuş mu */
export async function getViewer(): Promise<Viewer | null> {
  const { user } = await getUser();
  if (!user) return null;
  const meta = user.user_metadata ?? {};
  const d = db();
  const [mod, mute] = await Promise.all([
    d.from("hb_moderators").select("user_id").eq("user_id", user.id).maybeSingle(),
    d.from("hb_mutes").select("until").eq("user_id", user.id).maybeSingle(),
  ]);
  if (tableMissing(mod.error)) throw new Error("KAMPUS_SQL");
  const until = mute.data ? ((mute.data.until as string | null) ?? "kalici") : null;
  const active = until === "kalici" || (until !== null && until > new Date().toISOString());
  return {
    id: user.id,
    username: String(meta.username ?? "bee"),
    university: String(meta.university ?? "").trim(),
    department: meta.department ? String(meta.department) : null,
    rulesAccepted: Boolean(meta.kampus_kurallar),
    isMod: !!mod.data,
    mutedUntil: active ? until : null,
  };
}

/** Kullanıcının beğendiği gönderiler (verilen listeden) */
async function likedSet(userId: string, ids: string[]) {
  if (ids.length === 0) return new Set<string>();
  const { data } = await db().from("hb_post_likes").select("post_id").eq("user_id", userId).in("post_id", ids);
  return new Set((data ?? []).map((r) => r.post_id as string));
}

/** Kullanıcının ankette seçtiği seçenekler */
async function voteMap(userId: string, posts: Post[]) {
  const ids = posts.filter((p) => p.poll).map((p) => p.id);
  if (ids.length === 0) return new Map<string, number>();
  const { data } = await db().from("hb_poll_votes").select("post_id,option").eq("user_id", userId).in("post_id", ids);
  return new Map((data ?? []).map((r) => [r.post_id as string, Number(r.option)]));
}

/** Üniversite akışı: en yeni ana gönderiler. Gizlenenler yalnızca sahibine ve moderatöre görünür. */
export async function loadFeed(v: Viewer, opts: { department?: boolean; before?: string; tag?: string }) {
  let q = db()
    .from("hb_posts")
    .select(COLS)
    .eq("university", v.university)
    .is("parent_id", null)
    .order("created_at", { ascending: false })
    .limit(PAGE + 1);
  if (opts.department && v.department) q = q.eq("department", v.department);
  if (opts.tag) q = q.eq("tag", opts.tag);
  if (opts.before) q = q.lt("created_at", opts.before);
  const plain = !opts.department && !opts.tag && !opts.before;
  const [{ data, error }, pinRes] = await Promise.all([
    q,
    plain
      ? db()
          .from("hb_posts")
          .select(COLS)
          .eq("university", v.university)
          .eq("pinned", true)
          .is("parent_id", null)
          .limit(3)
      : Promise.resolve({ data: [] as Post[], error: null }),
  ]);
  if (error) throw new Error(tableMissing(error) ? "KAMPUS_SQL" : error.message);
  const visible = (p: Post) => !p.hidden || p.user_id === v.id || v.isMod;
  const pinned = ((pinRes.data ?? []) as Post[]).filter(visible);
  const pinnedIds = new Set(pinned.map((p) => p.id));
  const all = ((data ?? []) as Post[]).filter((p) => visible(p) && !pinnedIds.has(p.id));
  const more = (data ?? []).length > PAGE;
  const posts = all.slice(0, PAGE);
  const shown = [...pinned, ...posts];
  const [liked, votes] = await Promise.all([
    likedSet(
      v.id,
      shown.map((p) => p.id),
    ),
    voteMap(v.id, shown),
  ]);
  return {
    pinned,
    posts,
    more,
    liked,
    votes,
    last: (data ?? []).slice(0, PAGE).at(-1)?.created_at as string | undefined,
  };
}

/** Bir kullanıcının (aynı üniversitedeki) ana gönderileri */
export async function loadUserPosts(v: Viewer, username: string) {
  const { data } = await db()
    .from("hb_posts")
    .select(COLS)
    .eq("university", v.university)
    .eq("username", username)
    .is("parent_id", null)
    .order("created_at", { ascending: false })
    .limit(50);
  const posts = ((data ?? []) as Post[]).filter((p) => !p.hidden || p.user_id === v.id || v.isMod);
  const [liked, votes] = await Promise.all([
    likedSet(
      v.id,
      posts.map((p) => p.id),
    ),
    voteMap(v.id, posts),
  ]);
  const { count: replies } = await db()
    .from("hb_posts")
    .select("id", { count: "exact", head: true })
    .eq("university", v.university)
    .eq("username", username)
    .not("parent_id", "is", null);
  return { posts, liked, votes, replies: replies ?? 0, department: posts[0]?.department ?? null };
}

/** Tek gönderi ve yanıtları (başka üniversitenin gönderisi açılamaz) */
export async function loadThread(v: Viewer, id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const d = db();
  const { data: post } = await d.from("hb_posts").select(COLS).eq("id", id).maybeSingle();
  if (!post) return null;
  const p = post as Post;
  if (p.university !== v.university && !v.isMod) return null;
  if (p.hidden && p.user_id !== v.id && !v.isMod) return null;
  const { data: rep } = await d
    .from("hb_posts")
    .select(COLS)
    .eq("parent_id", p.id)
    .order("created_at", { ascending: true })
    .limit(200);
  const replies = ((rep ?? []) as Post[]).filter((r) => !r.hidden || r.user_id === v.id || v.isMod);
  const [liked, votes] = await Promise.all([likedSet(v.id, [p.id, ...replies.map((r) => r.id)]), voteMap(v.id, [p])]);
  return { post: p, replies, liked, votes };
}

/** Moderasyon kuyruğu: şikâyet alıp henüz bakılmamış gönderiler (tüm üniversiteler) */
export async function loadReported() {
  const d = db();
  const { data } = await d
    .from("hb_posts")
    .select(COLS)
    .gt("report_count", 0)
    .eq("reviewed", false)
    .order("report_count", { ascending: false })
    .limit(100);
  const posts = (data ?? []) as Post[];
  const ids = posts.map((p) => p.id);
  const { data: reps } = ids.length
    ? await d.from("hb_post_reports").select("post_id,reason").in("post_id", ids)
    : { data: [] as { post_id: string; reason: string }[] };
  const reasons = new Map<string, Record<string, number>>();
  for (const r of reps ?? []) {
    const m = reasons.get(r.post_id) ?? {};
    m[r.reason] = (m[r.reason] ?? 0) + 1;
    reasons.set(r.post_id, m);
  }
  const { data: mutes } = await d.from("hb_mutes").select("user_id,until,reason");
  return { posts, reasons, mutes: (mutes ?? []) as { user_id: string; until: string | null; reason: string | null }[] };
}

// ---------- İçerik filtresi ----------
// Ağır küfür ve hakaretler: harf oyunlarına karşı sadeleştirilmiş metinde aranır.
const BANNED = [
  "orospu",
  "amina koy",
  "aminakoy",
  "amk",
  "siktir",
  "sikerim",
  "sikeyim",
  "yarrak",
  "pezevenk",
  "kahpe",
  "ibne",
  "gavat",
  "pic kurusu",
  "orosbu",
  "amcik",
  "yavsak",
  "serefsiz",
  "got veren",
];

function simplify(s: string) {
  return s
    .toLocaleLowerCase("tr-TR")
    .replace(/[ıİ]/g, "i")
    .replace(/ş/g, "s")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[@4]/g, "a")
    .replace(/[1!|]/g, "i")
    .replace(/0/g, "o")
    .replace(/3/g, "e")
    .replace(/\$|5/g, "s")
    .replace(/[^a-z\s]/g, "")
    .replace(/(.)\1{2,}/g, "$1")
    .replace(/\s+/g, " ");
}

/** Metin kurallara aykırıysa kullanıcıya gösterilecek nedeni döndürür */
export function contentProblem(body: string): string | null {
  const s = " " + simplify(body) + " ";
  const squeezed = s.replace(/\s/g, "");
  for (const w of BANNED) {
    const ww = w.replace(/\s/g, "");
    if (w.length <= 3 ? s.includes(` ${w} `) : squeezed.includes(ww)) {
      return "Bu yazıda küfür ya da hakaret var gibi görünüyor. Kovanda kibar olalım, Bee.";
    }
  }
  // Telefon numarası ve e-posta: kişisel bilgi paylaşımını engelle
  if (/(\+?90[\s-]?)?0?5\d{2}[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}/.test(body)) {
    return "Telefon numarası paylaşamazsın. Kişisel bilgiler Kampüs'te yer almaz.";
  }
  if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(body)) {
    return "E-posta adresi paylaşamazsın. Kişisel bilgiler Kampüs'te yer almaz.";
  }
  return null;
}

/** "3 dk", "2 sa", "dün", "14 Ara" */
export function ago(iso: string, now = Date.now()) {
  const diff = Math.max(0, now - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "şimdi";
  if (diff < 3600) return `${Math.floor(diff / 60)} dk`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} sa`;
  if (diff < 2 * 86400) return "dün";
  if (diff < 7 * 86400) return `${Math.floor(diff / 86400)} gün`;
  return new Date(iso).toLocaleDateString("tr-TR", { day: "numeric", month: "short", timeZone: "Europe/Istanbul" });
}
