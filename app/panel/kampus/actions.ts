"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import {
  COOLDOWN_SEC,
  DAILY_LIMIT,
  HIDE_AT,
  MAX_LEN,
  PHOTO_BUCKET,
  PHOTO_DAILY,
  contentProblem,
  db,
  getViewer,
  photoReady,
  removePhotos,
  TAGS,
  type Post,
  type Viewer,
} from "@/lib/kampus";
import { notifyKampus, snippet } from "@/lib/kampus-notify";
import { getUser } from "@/lib/supabase/server";

export type ComposeState = { error?: string; ok?: number };

const refresh = (postId?: string | null) => {
  revalidatePath("/panel/kampus");
  if (postId) revalidatePath(`/panel/kampus/${postId}`);
};

/** Gönderiyi bul ve kullanıcının görebileceği bir gönderi olduğunu doğrula */
async function ownPostAccess(v: Viewer, id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await db()
    .from("hb_posts")
    .select(
      `id,user_id,university,parent_id,hidden,reviewed,report_count,body,poll${(await photoReady()) ? ",image_path,thumb_path" : ""}`,
    )
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  const p = data as unknown as Pick<
    Post,
    "id" | "user_id" | "university" | "parent_id" | "hidden" | "reviewed" | "report_count" | "body" | "poll"
  > &
    Partial<Pick<Post, "image_path" | "thumb_path">>;
  if (p.university !== v.university && !v.isMod) return null;
  return p;
}

async function recountReplies(parentId: string) {
  const d = db();
  const { count } = await d
    .from("hb_posts")
    .select("id", { count: "exact", head: true })
    .eq("parent_id", parentId)
    .eq("hidden", false);
  await d
    .from("hb_posts")
    .update({ reply_count: count ?? 0 })
    .eq("id", parentId);
}

/** Kampüs kurallarını kabul et (bir kez) */
export async function acceptRules() {
  const { supabase } = await getUser();
  await supabase.auth.updateUser({ data: { kampus_kurallar: new Date().toISOString().slice(0, 10) } });
  refresh();
  revalidatePath("/panel/bosluk"); // BOŞLUK aynı kuralları kullanır
}

const MAX_PHOTO = 700 * 1024;
const MAX_THUMB = 200 * 1024;

/** Dosyanın gerçekten WebP ya da JPEG olduğunu ilk baytlarından anla (uzantıya güvenme) */
function imageType(b: Uint8Array): "image/webp" | "image/jpeg" | null {
  const ascii = (i: number, n: number) => String.fromCharCode(...b.slice(i, i + n));
  if (b.length > 12 && ascii(0, 4) === "RIFF" && ascii(8, 4) === "WEBP") return "image/webp";
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  return null;
}

type PhotoIn = { full: Uint8Array; thumb: Uint8Array; type: "image/webp" | "image/jpeg"; w: number; h: number };

/** Formdaki fotoğrafı doğrula. Fotoğraf yoksa null, sorun varsa hata metni. */
async function readPhoto(formData: FormData): Promise<PhotoIn | null | string> {
  const full = formData.get("photo");
  const thumb = formData.get("thumb");
  if (!(full instanceof Blob) || full.size === 0) return null;
  if (!(thumb instanceof Blob) || thumb.size === 0) return "Fotoğraf hazırlanamadı. Tekrar seç.";
  if (full.size > MAX_PHOTO || thumb.size > MAX_THUMB) return "Fotoğraf çok büyük. Başka bir fotoğraf dene.";
  const a = new Uint8Array(await full.arrayBuffer());
  const b = new Uint8Array(await thumb.arrayBuffer());
  const type = imageType(a);
  if (!type || imageType(b) !== type) return "Sadece fotoğraf yükleyebilirsin.";
  const w = Number(formData.get("photo_w"));
  const h = Number(formData.get("photo_h"));
  if (!Number.isInteger(w) || !Number.isInteger(h) || w < 1 || h < 1 || w > 4000 || h > 4000)
    return "Fotoğraf hazırlanamadı. Tekrar seç.";
  return { full: a, thumb: b, type, w, h };
}

/** Yeni gönderi ya da yanıt */
export async function createPost(_prev: ComposeState, formData: FormData): Promise<ComposeState> {
  const v = await getViewer();
  if (!v) return { error: "Oturumun kapanmış. Tekrar giriş yap." };
  if (!v.university) return { error: "Önce profilinden üniversiteni seç." };
  if (!v.rulesAccepted) return { error: "Önce Kampüs kurallarını kabul et." };
  if (v.mutedUntil) {
    return {
      error:
        v.mutedUntil === "kalici"
          ? "Hesabın Kampüs'te yazamaz. Moderatör kararı."
          : `Kampüs'te ${new Date(v.mutedUntil).toLocaleDateString("tr-TR", { day: "numeric", month: "long" })} tarihine kadar yazamazsın.`,
    };
  }

  const body = String(formData.get("body") ?? "")
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  const parentId = String(formData.get("parent_id") ?? "") || null;
  const tagRaw = String(formData.get("tag") ?? "");
  const tag = TAGS.some((t) => t.id === tagRaw) ? tagRaw : null;
  const options = formData
    .getAll("poll_option")
    .map((o) => String(o).replace(/\s+/g, " ").trim())
    .filter(Boolean);
  const wantsPoll = formData.get("poll") === "on" && !parentId;
  if (wantsPoll && (options.length < 2 || options.length > 4)) return { error: "Ankete 2 ile 4 arasında seçenek yaz." };
  if (wantsPoll && options.some((o) => [...o].length > 40))
    return { error: "Anket seçenekleri en fazla 40 karakter olabilir." };
  if (wantsPoll && new Set(options.map((o) => o.toLocaleLowerCase("tr-TR"))).size !== options.length)
    return { error: "Anket seçenekleri birbirinden farklı olmalı." };
  if (!body) return { error: "Boş gönderi paylaşılamaz." };
  if ([...body].length > MAX_LEN) return { error: `En fazla ${MAX_LEN} karakter yazabilirsin.` };
  const problem = contentProblem(wantsPoll ? `${body}\n${options.join("\n")}` : body);
  if (problem) return { error: problem };

  const photo = await readPhoto(formData);
  if (typeof photo === "string") return { error: photo };
  if (photo) {
    if (parentId) return { error: "Yanıtlara fotoğraf eklenemez." };
    if (wantsPoll) return { error: "Ankete fotoğraf eklenemez. İkisinden birini seç." };
    if (!v.canPhoto) return { error: v.photoNote ?? "Fotoğraf paylaşamazsın." };
    if (!(await photoReady()))
      return { error: "Fotoğraf paylaşımı henüz açılmadı. Yazını fotoğrafsız paylaşabilirsin." };
  }

  const d = db();
  // Hız sınırı: art arda gönderi ve günlük toplam
  const dayAgo = new Date(Date.now() - 86400_000).toISOString();
  const { data: recent } = await d
    .from("hb_posts")
    .select("created_at")
    .eq("user_id", v.id)
    .gte("created_at", dayAgo)
    .order("created_at", { ascending: false })
    .limit(DAILY_LIMIT);
  const list = recent ?? [];
  if (list.length >= DAILY_LIMIT) return { error: "Bugünlük yazma hakkın doldu. Yarın devam, Bee." };
  if (list[0] && Date.now() - new Date(list[0].created_at as string).getTime() < COOLDOWN_SEC * 1000) {
    return { error: "Biraz yavaş, Bee. Birkaç saniye sonra tekrar dene." };
  }

  let parent: Awaited<ReturnType<typeof ownPostAccess>> = null;
  if (parentId) {
    parent = await ownPostAccess(v, parentId);
    if (!parent || parent.parent_id) return { error: "Yanıtlamak istediğin gönderi bulunamadı." };
    if (parent.university !== v.university)
      return { error: "Sadece kendi üniversitendeki gönderilere yanıt verebilirsin." };
  }

  let image: { image_path: string; thumb_path: string; image_w: number; image_h: number } | null = null;
  if (photo) {
    const { count } = await d
      .from("hb_posts")
      .select("id", { count: "exact", head: true })
      .eq("user_id", v.id)
      .gte("created_at", dayAgo)
      .not("image_path", "is", null);
    if ((count ?? 0) >= PHOTO_DAILY) return { error: `Bir günde en fazla ${PHOTO_DAILY} fotoğraf paylaşabilirsin.` };
    const id = crypto.randomUUID();
    const ext = photo.type === "image/webp" ? "webp" : "jpg";
    const paths = { full: `${v.id}/${id}.${ext}`, thumb: `${v.id}/${id}-k.${ext}` };
    const bucket = d.storage.from(PHOTO_BUCKET);
    const opts = { contentType: photo.type, cacheControl: "31536000", upsert: false };
    const [a, b] = await Promise.all([
      bucket.upload(paths.full, photo.full, opts),
      bucket.upload(paths.thumb, photo.thumb, opts),
    ]);
    if (a.error || b.error) {
      await removePhotos([a.error ? null : paths.full, b.error ? null : paths.thumb]);
      console.error("[kampus] fotoğraf yüklenemedi:", (a.error ?? b.error)?.message);
      return { error: "Fotoğraf yüklenemedi. Biraz sonra tekrar dene." };
    }
    image = { image_path: paths.full, thumb_path: paths.thumb, image_w: photo.w, image_h: photo.h };
  }

  const { error } = await d.from("hb_posts").insert({
    ...(image ?? {}),
    user_id: v.id,
    university: v.university,
    department: v.department,
    username: v.username,
    body,
    parent_id: parentId,
    ...(parentId ? {} : { tag }),
    ...(wantsPoll ? { poll: { options, counts: options.map(() => 0) } } : {}),
  });
  if (error) {
    if (image) await removePhotos([image.image_path, image.thumb_path]);
    return { error: "Gönderi paylaşılamadı. Biraz sonra tekrar dene." };
  }
  if (parentId) await recountReplies(parentId);
  // Yanıt geldiğini gönderi sahibine haber ver (yanıt ekranda göründükten sonra)
  if (parent && parent.user_id !== v.id) {
    const to = parent.user_id;
    const pid = parent.id;
    after(() =>
      notifyKampus(to, "kampusReply", `${pid}:${v.id}`, {
        title: `@${v.username} gönderine yanıt verdi`,
        body: snippet(body),
        url: `/panel/kampus/${pid}`,
      }),
    );
  }
  refresh(parentId);
  return { ok: Date.now() };
}

/** Beğen / beğeniyi geri al */
export async function toggleLike(postId: string): Promise<{ liked: boolean; count: number } | null> {
  const v = await getViewer();
  if (!v) return null;
  const p = await ownPostAccess(v, postId);
  if (!p) return null;
  const d = db();
  const { data: ex } = await d
    .from("hb_post_likes")
    .select("post_id")
    .eq("post_id", postId)
    .eq("user_id", v.id)
    .maybeSingle();
  if (ex) await d.from("hb_post_likes").delete().eq("post_id", postId).eq("user_id", v.id);
  else {
    // Kullanıcı adı "Bildirimler" listesinde "@x gönderini beğendi" demek için tutulur (supabase/11)
    const ins = await d.from("hb_post_likes").insert({ post_id: postId, user_id: v.id, username: v.username });
    if (ins.error && ins.error.code !== "23505")
      await d.from("hb_post_likes").insert({ post_id: postId, user_id: v.id });
  }
  const { count } = await d
    .from("hb_post_likes")
    .select("post_id", { count: "exact", head: true })
    .eq("post_id", postId);
  await d
    .from("hb_posts")
    .update({ like_count: count ?? 0 })
    .eq("id", postId);
  // Beğeniyi gönderi sahibine haber ver (bir gönderi için günde en fazla bir bildirim)
  if (!ex && p.user_id !== v.id) {
    const to = p.user_id;
    const n = count ?? 1;
    after(() =>
      notifyKampus(to, "kampusLike", postId, {
        title: n > 1 ? `@${v.username} ve ${n - 1} kişi daha gönderini beğendi` : `@${v.username} gönderini beğendi`,
        body: snippet(p.body),
        url: `/panel/kampus/${p.parent_id ?? postId}`,
      }),
    );
  }
  return { liked: !ex, count: count ?? 0 };
}

const REASONS = ["hakaret", "kisisel", "spam", "diger"] as const;

/** Şikâyet et: HIDE_AT şikâyette gönderi moderatör bakana kadar gizlenir */
export async function reportPost(postId: string, reason: string): Promise<{ ok?: boolean; error?: string }> {
  const v = await getViewer();
  if (!v) return { error: "Oturumun kapanmış." };
  if (!REASONS.includes(reason as (typeof REASONS)[number])) return { error: "Bir neden seç." };
  const p = await ownPostAccess(v, postId);
  if (!p) return { error: "Gönderi bulunamadı." };
  if (p.user_id === v.id) return { error: "Kendi gönderini şikâyet edemezsin; istersen silebilirsin." };
  const d = db();
  const { error } = await d.from("hb_post_reports").insert({ post_id: postId, user_id: v.id, reason });
  if (error) return { error: error.code === "23505" ? "Bu gönderiyi zaten şikâyet ettin." : "Şikâyet gönderilemedi." };
  const { count } = await d
    .from("hb_post_reports")
    .select("post_id", { count: "exact", head: true })
    .eq("post_id", postId);
  const n = count ?? 0;
  await d
    .from("hb_posts")
    .update({ report_count: n, ...(n >= HIDE_AT && !p.reviewed ? { hidden: true } : {}) })
    .eq("id", postId);
  if (p.parent_id && n >= HIDE_AT && !p.reviewed) await recountReplies(p.parent_id);
  refresh(p.parent_id ?? postId);
  return { ok: true };
}

/** Sil: kendi gönderin ya da moderatörsen herhangi biri */
export async function deletePost(postId: string): Promise<{ ok?: boolean; error?: string }> {
  const v = await getViewer();
  if (!v) return { error: "Oturumun kapanmış." };
  const p = await ownPostAccess(v, postId);
  if (!p) return { error: "Gönderi bulunamadı." };
  if (p.user_id !== v.id && !v.isMod) return { error: "Sadece kendi gönderini silebilirsin." };
  const d = db();
  await d.from("hb_posts").delete().eq("parent_id", postId);
  await d.from("hb_posts").delete().eq("id", postId);
  await removePhotos([p.image_path, p.thumb_path]);
  if (p.parent_id) await recountReplies(p.parent_id);
  refresh(p.parent_id);
  return { ok: true };
}

// ---------- Moderatör işlemleri ----------
async function requireMod() {
  const v = await getViewer();
  if (!v?.isMod) throw new Error("Bu işlem için moderatör olmalısın.");
  return v;
}

/** "Sorun yok": gönderiyi göster, şikâyetleri kapat */
export async function modApprove(postId: string) {
  await requireMod();
  const d = db();
  const { data } = await d.from("hb_posts").select("parent_id").eq("id", postId).maybeSingle();
  await d.from("hb_posts").update({ hidden: false, reviewed: true }).eq("id", postId);
  if (data?.parent_id) await recountReplies(data.parent_id as string);
  revalidatePath("/panel/kampus/moderasyon");
  refresh(data?.parent_id as string | null);
}

/** Gizle (silmeden) */
export async function modHide(postId: string) {
  await requireMod();
  const d = db();
  const { data } = await d.from("hb_posts").select("parent_id").eq("id", postId).maybeSingle();
  await d.from("hb_posts").update({ hidden: true, reviewed: true }).eq("id", postId);
  if (data?.parent_id) await recountReplies(data.parent_id as string);
  revalidatePath("/panel/kampus/moderasyon");
  refresh(data?.parent_id as string | null);
}

/** Moderatör silmesi */
export async function modDelete(postId: string) {
  await requireMod();
  await deletePost(postId);
  revalidatePath("/panel/kampus/moderasyon");
}

/** Sustur: days boşsa kalıcı */
export async function modMute(userId: string, days: number | null) {
  const v = await requireMod();
  if (userId === v.id) return;
  const until = days ? new Date(Date.now() + days * 86400_000).toISOString() : null;
  await db().from("hb_mutes").upsert({ user_id: userId, until, reason: "moderatör" }, { onConflict: "user_id" });
  revalidatePath("/panel/kampus/moderasyon");
}

export async function modUnmute(userId: string) {
  await requireMod();
  await db().from("hb_mutes").delete().eq("user_id", userId);
  revalidatePath("/panel/kampus/moderasyon");
}

/** Ankete oy ver (bir kişi bir kez; değiştirilemez) */
export async function votePoll(postId: string, option: number): Promise<{ counts?: number[]; error?: string }> {
  const v = await getViewer();
  if (!v) return { error: "Oturumun kapanmış." };
  const p = await ownPostAccess(v, postId);
  if (!p?.poll) return { error: "Anket bulunamadı." };
  if (!Number.isInteger(option) || option < 0 || option >= p.poll.options.length) return { error: "Geçersiz seçenek." };
  const d = db();
  const { error } = await d.from("hb_poll_votes").insert({ post_id: postId, user_id: v.id, option });
  if (error && error.code !== "23505") return { error: "Oyun kaydedilemedi." };
  const { data } = await d.from("hb_poll_votes").select("option").eq("post_id", postId).limit(100000);
  const counts = p.poll.options.map((_, i) => (data ?? []).filter((r) => Number(r.option) === i).length);
  await d
    .from("hb_posts")
    .update({ poll: { options: p.poll.options, counts } })
    .eq("id", postId);
  revalidatePath("/panel/kampus");
  return { counts };
}

/** Sabitle / sabitlemeyi kaldır (moderatör). Üniversite başına en fazla 3 sabit gönderi. */
export async function modPin(postId: string, pin: boolean): Promise<{ error?: string }> {
  const v = await requireMod();
  const p = await ownPostAccess(v, postId);
  if (!p || p.parent_id) return { error: "Sadece ana gönderiler sabitlenebilir." };
  const d = db();
  if (pin) {
    const { count } = await d
      .from("hb_posts")
      .select("id", { count: "exact", head: true })
      .eq("university", p.university)
      .eq("pinned", true);
    if ((count ?? 0) >= 3) return { error: "En fazla 3 gönderi sabitlenebilir. Önce birini kaldır." };
  }
  await d.from("hb_posts").update({ pinned: pin }).eq("id", postId);
  refresh(postId);
  return {};
}

/** Kampüs bildirimlerine bakıldı: rozet sıfırlanır */
export async function markKampusSeen() {
  const { supabase, user } = await getUser();
  if (!user) return;
  await supabase.auth.updateUser({ data: { kampus_seen: new Date().toISOString() } });
  revalidatePath("/panel/kampus");
}
