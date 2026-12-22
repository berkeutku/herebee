import "server-only";
import { createAdminClient } from "./supabase/admin";
import { SUPABASE_URL } from "./supabase/env";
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
/** Fotoğraf: bir günde en fazla bu kadar fotoğraflı gönderi */
export const PHOTO_DAILY = 3;
/** Fotoğraf atabilmek için hesabın en az bu kadar günlük olması gerekir */
export const PHOTO_MIN_DAYS = 7;
/** Fotoğrafların durduğu Supabase Storage kovası */
export const PHOTO_BUCKET = "kampus";

/** Kovadaki bir dosyanın herkese açık adresi (dosya adları tahmin edilemez rastgele kimliklerdir) */
export const photoUrl = (path: string) => `${SUPABASE_URL}/storage/v1/object/public/${PHOTO_BUCKET}/${path}`;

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
  /** Fotoğraf (kovadaki yolu), küçük hali ve boyutları; fotoğrafsız gönderide boş */
  image_path: string | null;
  thumb_path: string | null;
  image_w: number | null;
  image_h: number | null;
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
  /** Hesap en az PHOTO_MIN_DAYS günlük mü (fotoğraf atabilir mi) */
  canPhoto: boolean;
  /** Fotoğraf atabileceği gün (hesap yeniyse) */
  photoFrom: string | null;
  /** Hesap yeniyse fotoğrafın neden kapalı olduğu */
  photoNote: string | null;
  /** Kampüs bildirimlerine en son bakılan an (rozet bundan sonrakileri sayar) */
  seenAt: string;
};

const COLS =
  "id,user_id,university,department,username,body,parent_id,like_count,reply_count,report_count,hidden,reviewed,created_at,tag,pinned,poll,image_path,thumb_path,image_w,image_h";

const OLD_COLS =
  "id,user_id,university,department,username,body,parent_id,like_count,reply_count,report_count,hidden,reviewed,created_at,tag,pinned,poll";

export const db = () => createAdminClient();

// Fotoğraf sütunları supabase/11 dosyası çalıştırılınca gelir. O zamana kadar Kampüs eskisi gibi çalışsın.
let photoCols: { ok: boolean; at: number } | null = null;
/** hb_posts'ta fotoğraf sütunları var mı (sonuç bir dakika saklanır) */
export async function photoReady() {
  if (photoCols && (photoCols.ok || Date.now() - photoCols.at < 60_000)) return photoCols.ok;
  const { error } = await db().from("hb_posts").select("image_path").limit(1);
  photoCols = { ok: !error, at: Date.now() };
  return photoCols.ok;
}
const cols = async (): Promise<string> => ((await photoReady()) ? COLS : OLD_COLS);
/** Eski şemadan gelen satırlarda fotoğraf alanlarını boş say */
const norm = (rows: unknown[] | null) =>
  ((rows ?? []) as Post[]).map((p) => ({
    ...p,
    image_path: p.image_path ?? null,
    thumb_path: p.thumb_path ?? null,
    image_w: p.image_w ?? null,
    image_h: p.image_h ?? null,
  }));

/** Tablolar henüz kurulmadıysa (SQL 09 çalıştırılmadı) */
export const tableMissing = (e: { code?: string; message?: string } | null) =>
  !!e && (e.code === "42P01" || e.code === "PGRST205" || /hb_posts|hb_mutes|hb_moderators/.test(e.message ?? ""));

const photoReadyAt = (createdAt?: string) =>
  (createdAt ? new Date(createdAt).getTime() : Date.now()) + PHOTO_MIN_DAYS * 86400_000;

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
    seenAt: String(meta.kampus_seen ?? user.created_at ?? new Date().toISOString()),
    canPhoto: photoReadyAt(user.created_at) <= Date.now(),
    photoFrom:
      photoReadyAt(user.created_at) > Date.now() ? new Date(photoReadyAt(user.created_at)).toISOString() : null,
    photoNote:
      photoReadyAt(user.created_at) > Date.now()
        ? `Fotoğraf paylaşmak için hesabının en az ${PHOTO_MIN_DAYS} günlük olması gerekiyor. ${new Date(
            photoReadyAt(user.created_at),
          ).toLocaleDateString("tr-TR", {
            day: "numeric",
            month: "long",
            timeZone: "Europe/Istanbul",
          })} tarihinden sonra paylaşabilirsin.`
        : null,
  };
}

/** Kovadaki dosyaları sil (gönderi ya da hesap silinince) */
export async function removePhotos(paths: (string | null | undefined)[]) {
  const list = paths.filter((p): p is string => !!p);
  if (list.length === 0) return;
  const { error } = await db().storage.from(PHOTO_BUCKET).remove(list);
  if (error) console.error("[kampus] fotoğraf silinemedi:", error.message);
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
    .select(await cols())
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
          .select(await cols())
          .eq("university", v.university)
          .eq("pinned", true)
          .is("parent_id", null)
          .limit(3)
      : Promise.resolve({ data: [] as Post[], error: null }),
  ]);
  if (error) throw new Error(tableMissing(error) ? "KAMPUS_SQL" : error.message);
  const visible = (p: Post) => !p.hidden || p.user_id === v.id || v.isMod;
  const pinned = norm(pinRes.data).filter(visible);
  const pinnedIds = new Set(pinned.map((p) => p.id));
  const all = norm(data).filter((p) => visible(p) && !pinnedIds.has(p.id));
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
    last: norm(data).slice(0, PAGE).at(-1)?.created_at,
  };
}

/** Bir kullanıcının (aynı üniversitedeki) ana gönderileri */
export async function loadUserPosts(v: Viewer, username: string) {
  const { data } = await db()
    .from("hb_posts")
    .select(await cols())
    .eq("university", v.university)
    .eq("username", username)
    .is("parent_id", null)
    .order("created_at", { ascending: false })
    .limit(50);
  const posts = norm(data).filter((p) => !p.hidden || p.user_id === v.id || v.isMod);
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
  const { data: post } = await d
    .from("hb_posts")
    .select(await cols())
    .eq("id", id)
    .maybeSingle();
  if (!post) return null;
  const p = norm([post])[0];
  if (p.university !== v.university && !v.isMod) return null;
  if (p.hidden && p.user_id !== v.id && !v.isMod) return null;
  const { data: rep } = await d
    .from("hb_posts")
    .select(await cols())
    .eq("parent_id", p.id)
    .order("created_at", { ascending: true })
    .limit(200);
  const replies = norm(rep).filter((r) => !r.hidden || r.user_id === v.id || v.isMod);
  const [liked, votes] = await Promise.all([likedSet(v.id, [p.id, ...replies.map((r) => r.id)]), voteMap(v.id, [p])]);
  return { post: p, replies, liked, votes };
}

/** Moderasyon kuyruğu: şikâyet alıp henüz bakılmamış gönderiler (tüm üniversiteler) */
export async function loadReported() {
  const d = db();
  const { data } = await d
    .from("hb_posts")
    .select(await cols())
    .gt("report_count", 0)
    .eq("reviewed", false)
    .order("report_count", { ascending: false })
    .limit(100);
  const posts = norm(data);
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

// ---------- Bildirimler (beğeni ve yanıtlar) ----------
export type Activity = {
  kind: "like" | "reply";
  /** Beğenilen ya da yanıtlanan gönderi */
  postId: string;
  /** Açılacak sayfa: ana gönderi */
  threadId: string;
  /** Kendi gönderinden kısa alıntı */
  mine: string;
  at: string;
  /** Beğenenler ya da yanıtlayan (en yeni önce); eski beğenilerde ad yoksa boş */
  who: string[];
  count: number;
  /** Yanıtın kendisi */
  reply?: string;
};

const clip = (s: string, n = 80) => {
  const one = s.replace(/\s+/g, " ").trim();
  return one.length > n ? one.slice(0, n - 1) + "…" : one;
};

/** Son 30 günde gönderilerine gelen beğeni ve yanıtlar; `since` sonrası olanların sayısı da döner */
export async function loadActivity(v: Viewer, since?: string | null) {
  const d = db();
  const from = new Date(Date.now() - 30 * 86400_000).toISOString();
  const { data: mine } = await d
    .from("hb_posts")
    .select("id,parent_id,body")
    .eq("user_id", v.id)
    .order("created_at", { ascending: false })
    .limit(150);
  const posts = (mine ?? []) as { id: string; parent_id: string | null; body: string }[];
  if (posts.length === 0) return { items: [] as Activity[], unread: 0 };
  const ids = posts.map((p) => p.id);
  const byId = new Map(posts.map((p) => [p.id, p]));

  type LikeRow = { post_id: string; user_id: string; username?: string | null; created_at: string };
  const likeQuery = (c: string) =>
    d
      .from("hb_post_likes")
      .select(c)
      .in("post_id", ids)
      .gte("created_at", from)
      .order("created_at", { ascending: false })
      .limit(500);
  let likes = await likeQuery("post_id,user_id,username,created_at");
  // supabase/11 çalışmadıysa beğenide kullanıcı adı sütunu yok
  if (likes.error) likes = await likeQuery("post_id,user_id,created_at");
  const { data: reps } = await d
    .from("hb_posts")
    .select("id,parent_id,user_id,username,body,created_at,hidden")
    .in("parent_id", ids)
    .gte("created_at", from)
    .order("created_at", { ascending: false })
    .limit(200);

  const items: Activity[] = [];
  let unread = 0;
  const groups = new Map<string, Activity>();
  for (const l of ((likes.data ?? []) as unknown as LikeRow[]).filter((l) => l.user_id !== v.id)) {
    if (since && l.created_at > since) unread++;
    const p = byId.get(l.post_id)!;
    let g = groups.get(l.post_id);
    if (!g) {
      g = {
        kind: "like",
        postId: p.id,
        threadId: p.parent_id ?? p.id,
        mine: clip(p.body),
        at: l.created_at,
        who: [],
        count: 0,
      };
      groups.set(l.post_id, g);
      items.push(g);
    }
    g.count++;
    if (l.username && !g.who.includes(l.username)) g.who.push(l.username);
  }
  for (const r of (reps ?? []) as {
    id: string;
    parent_id: string;
    user_id: string;
    username: string;
    body: string;
    created_at: string;
    hidden: boolean;
  }[]) {
    if (r.user_id === v.id || r.hidden) continue;
    if (since && r.created_at > since) unread++;
    const p = byId.get(r.parent_id)!;
    items.push({
      kind: "reply",
      postId: p.id,
      threadId: p.id,
      mine: clip(p.body),
      at: r.created_at,
      who: [r.username],
      count: 1,
      reply: clip(r.body, 140),
    });
  }
  items.sort((a, b) => b.at.localeCompare(a.at));
  return { items: items.slice(0, 60), unread: since === undefined ? 0 : unread };
}

/** Kampüs'te ara: yazıda geçen kelime ya da @kullanıcı adı (yalnızca kendi üniversiten) */
export async function searchPosts(v: Viewer, raw: string) {
  const q = raw
    .replace(/[%_*,()\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
  if (q.replace(/^@/, "").length < 2) return { q, posts: [] as Post[], liked: new Set<string>() };
  let query = db()
    .from("hb_posts")
    .select(await cols())
    .eq("university", v.university)
    .order("created_at", { ascending: false })
    .limit(40);
  query = q.startsWith("@")
    ? query.eq("username", q.slice(1).toLocaleLowerCase("tr-TR"))
    : query.ilike("body", `%${q}%`);
  const { data } = await query;
  const posts = norm(data).filter((p) => !p.hidden || p.user_id === v.id || v.isMod);
  const liked = await likedSet(
    v.id,
    posts.map((p) => p.id),
  );
  return { q, posts, liked };
}
