"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { atMinute, isBarred, loadRoom, myGaps, overlaps } from "@/lib/bosluk";
import { ACTIVITIES, activityLabel, PLACES, REPORT_REASONS } from "@/lib/gaps";
import { contentProblem, db, getViewer, type Viewer } from "@/lib/kampus";
import { notifyGap } from "@/lib/kampus-notify";
import { istanbulParts } from "@/lib/time";

export type GapResult = { ok?: boolean; error?: string };

const UUID = /^[0-9a-f-]{36}$/i;
const refresh = () => {
  revalidatePath("/panel");
  revalidatePath("/panel/bosluk");
};

/** Masa açabilir, oturabilir ve yazabilir mi? */
async function allowed(): Promise<{ v: Viewer; error?: undefined } | { v?: undefined; error: string }> {
  const v = await getViewer().catch(() => null);
  if (!v) return { error: "Oturumun kapanmış. Tekrar giriş yap." };
  if (!v.university) return { error: "Önce profilinden üniversiteni seç." };
  if (!v.rulesAccepted) return { error: "Önce kovanın kurallarını kabul et." };
  if (v.mutedUntil) return { error: "Hesabın susturulmuş, masalara katılamazsın. Moderatör kararı." };
  if (await isBarred(v.id)) return { error: "Hakkında şikâyet var. Moderatör bakana kadar masalara katılamazsın." };
  return { v };
}

const RPC_ERROR: Record<string, string> = {
  masada: "Zaten bir masadasın. Önce oradan kalk.",
  sinir: "Bugünlük masa açma hakkın doldu. Garson yoruldu, Bee.",
  dolu: "Son sandalye az önce kapıldı.",
  yok: "Bu masa artık yok.",
};

export async function openTable(input: {
  gapFrom: number;
  activity: string;
  place: string;
  seats: number;
}): Promise<GapResult> {
  const { v, error } = await allowed();
  if (!v) return { error };
  if (!ACTIVITIES.some((a) => a.id === input.activity)) return { error: "Ne yapacağınızı seç." };
  if (!(PLACES as readonly string[]).includes(input.place)) return { error: "Buluşma yerini listeden seç." };
  if (![2, 3, 4].includes(input.seats)) return { error: "Masa 2, 3 ya da 4 kişilik olabilir." };
  const gap = (await myGaps()).find((g) => g.from === input.gapFrom);
  if (!gap) return { error: "Bu boşluk artık yok. Sayfayı yenile." };
  const now = istanbulParts();
  const { data, error: e } = await db().rpc("hb_gap_open", {
    p_user: v.id,
    p_username: v.username,
    p_university: v.university,
    p_activity: input.activity,
    p_place: input.place,
    p_seats: input.seats,
    p_starts: atMinute(now.date, Math.max(gap.from, now.minutes)),
    p_ends: atMinute(now.date, gap.to),
  });
  refresh();
  if (e) return { error: "Masa açılamadı. Biraz sonra tekrar dene." };
  return data === "ok" ? { ok: true } : { error: RPC_ERROR[String(data)] ?? "Masa açılamadı." };
}

export async function joinTable(tableId: string): Promise<GapResult> {
  const { v, error } = await allowed();
  if (!v) return { error };
  if (!UUID.test(tableId)) return { error: RPC_ERROR.yok };
  // Masanın saati gerçekten kendi boşluğuna denk gelmeli
  const { data: t } = await db()
    .from("hb_gap_tables")
    .select("starts_at,ends_at,activity")
    .eq("id", tableId)
    .eq("university", v.university)
    .maybeSingle();
  if (!t) return { error: RPC_ERROR.yok };
  const from = istanbulParts(new Date(t.starts_at as string)).minutes;
  const to = istanbulParts(new Date(t.ends_at as string)).minutes;
  const nowMin = istanbulParts().minutes;
  if (!(await myGaps()).some((g) => overlaps(g, from, to, nowMin)))
    return { error: "Bu masa senin boşluğuna uymuyor." };

  const { data, error: e } = await db().rpc("hb_gap_join", {
    p_user: v.id,
    p_username: v.username,
    p_university: v.university,
    p_table: tableId,
  });
  refresh();
  if (e) return { error: "Masaya oturulamadı. Biraz sonra tekrar dene." };
  if (data !== "ok") return { error: RPC_ERROR[String(data)] ?? "Masaya oturulamadı." };
  after(() =>
    tell(
      v,
      tableId,
      "gapJoin",
      v.id,
      `@${v.username} masana oturdu`,
      `${activityLabel(t.activity as string)} masası kalabalıklaşıyor.`,
    ),
  );
  return { ok: true };
}

/** Masadaki diğerlerine bildirim */
async function tell(
  v: Viewer,
  tableId: string,
  kind: "gapJoin" | "gapMessage",
  ref: string,
  title: string,
  body: string,
) {
  const { data } = await db()
    .from("hb_gap_members")
    .select("user_id")
    .eq("table_id", tableId)
    .is("left_at", null)
    .neq("user_id", v.id);
  await Promise.all(
    (data ?? []).map((m) =>
      notifyGap(m.user_id as string, kind, `${tableId}:${ref}`, { title, body, url: "/panel/bosluk" }),
    ),
  );
}

export async function sendMessage(tableId: string, raw: string): Promise<GapResult> {
  const { v, error } = await allowed();
  if (!v) return { error };
  const body = String(raw ?? "")
    .replace(/\s+/g, " ")
    .trim();
  if (!body) return { error: "Boş mesaj gönderilemez." };
  if (body.length > 200) return { error: "En fazla 200 karakter yazabilirsin." };
  const problem = contentProblem(body);
  if (problem) return { error: problem.replace(/Kampüs'te/g, "burada") };
  const room = await loadRoom(v.id, tableId).catch(() => null);
  if (!room) return { error: "Bu masa kapandı." };
  const mine = room.messages.filter((m) => m.userId === v.id);
  if (mine.filter((m) => Date.now() - Date.parse(m.at) < 20_000).length >= 5) return { error: "Biraz yavaş, Bee." };
  const { error: e } = await db()
    .from("hb_gap_messages")
    .insert({ table_id: tableId, user_id: v.id, username: v.username, body });
  if (e) return { error: "Mesaj gönderilemedi." };
  // Aynı masa için kişiye en fazla 10 dakikada bir "yeni mesaj" bildirimi
  const slot = String(Math.floor(Date.now() / 600_000));
  after(() => tell(v, tableId, "gapMessage", slot, "Masada yeni mesaj var", `@${v.username} bir şey yazdı.`));
  return { ok: true };
}

export async function leaveTable(tableId: string): Promise<GapResult> {
  const v = await getViewer().catch(() => null);
  if (!v || !UUID.test(tableId)) return { error: "Masadan kalkılamadı." };
  const { error } = await db().rpc("hb_gap_leave", { p_user: v.id, p_table: tableId });
  refresh();
  return error ? { error: "Masadan kalkılamadı. Tekrar dene." } : { ok: true };
}

/** Bu kişiyle son 24 saatte aynı masada bulundun mu? */
async function sharedTable(v: Viewer, tableId: string, userId: string) {
  if (!UUID.test(tableId) || !UUID.test(userId) || userId === v.id) return null;
  const { data } = await db().from("hb_gap_members").select("user_id,username").eq("table_id", tableId);
  if (!data?.some((m) => m.user_id === v.id)) return null;
  return data.find((m) => m.user_id === userId) ?? null;
}

/** Engelle; `reason` verilirse ayrıca şikâyet et. Aynı masadaysanız masadan kalkarsın. */
export async function blockMember(tableId: string, userId: string, reason?: string): Promise<GapResult> {
  const v = await getViewer().catch(() => null);
  if (!v) return { error: "Oturumun kapanmış." };
  if (reason && !REPORT_REASONS.some((r) => r.id === reason)) return { error: "Bir neden seç." };
  const other = await sharedTable(v, tableId, userId);
  if (!other) return { error: "Bu kişi bulunamadı." };
  const d = db();
  if (reason) {
    const { data: msgs } = await d
      .from("hb_gap_messages")
      .select("username,body")
      .eq("table_id", tableId)
      .order("id", { ascending: false })
      .limit(30);
    const { error } = await d.from("hb_gap_reports").insert({
      reporter_id: v.id,
      user_id: userId,
      username: other.username,
      university: v.university,
      reason,
      evidence: (msgs ?? []).reverse(),
    });
    if (error && error.code !== "23505") return { error: "Şikâyet gönderilemedi. Tekrar dene." };
  }
  const { error } = await d
    .from("hb_blocks")
    .upsert(
      { user_id: v.id, blocked_id: userId, blocked_username: other.username },
      { onConflict: "user_id,blocked_id" },
    );
  if (error) return { error: "Engellenemedi. Tekrar dene." };
  await d.rpc("hb_gap_leave", { p_user: v.id, p_table: tableId });
  refresh();
  return { ok: true };
}

export async function unblock(userId: string): Promise<GapResult> {
  const v = await getViewer().catch(() => null);
  if (!v || !UUID.test(userId)) return { error: "Engel kaldırılamadı." };
  const { error } = await db().from("hb_blocks").delete().eq("user_id", v.id).eq("blocked_id", userId);
  refresh();
  return error ? { error: "Engel kaldırılamadı." } : { ok: true };
}

/** Moderatör: şikâyeti kapat (kaydı ve mesaj kopyasını siler) */
export async function modCloseGapReport(id: string) {
  const v = await getViewer();
  if (!v?.isMod) throw new Error("Bu işlem için moderatör olmalısın.");
  if (!UUID.test(id)) return;
  await db().from("hb_gap_reports").delete().eq("id", id);
  revalidatePath("/panel/kampus/moderasyon");
}
