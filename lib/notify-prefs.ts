// Kullanıcının bildirim tercihleri (Supabase user_metadata.notif içinde tutulur).
// "Derse gittin mi?" sorusu uygulamanın temel özelliği olduğu için her zaman açıktır;
// diğer bildirimler buradan kapatılabilir.

export type NotifyPrefs = {
  pre: boolean; // derse 15 / 5 dakika kala ve günün son dersi
  morning: boolean; // sabah karşılama (pazartesi, cuma, sınav haftası dahil)
  weekly: boolean; // pazar akşamı haftalık değerlendirme
  nudge: boolean; // uzun süredir derse gitmeyenlere dürtme
  events: boolean; // sınav ve ödev hatırlatması (bir gün önce ve sabahında)
  kampus: boolean; // Kampüs: gönderine yanıt ve beğeni
  bosluk: boolean; // BOŞLUK: masana oturan ve masadaki mesajlar
};

export const DEFAULT_PREFS: NotifyPrefs = {
  pre: true,
  morning: true,
  weekly: true,
  nudge: true,
  events: true,
  kampus: true,
  bosluk: true,
};

export const PREF_LABELS: Record<keyof NotifyPrefs, { title: string; hint: string }> = {
  pre: { title: "Ders öncesi hatırlatma", hint: "15 ve 5 dakika kala dürtme" },
  morning: { title: "Sabah mesajı", hint: "Dersli günlerde günaydın" },
  weekly: { title: "Haftalık değerlendirme", hint: "Pazar akşamı haftanın özeti" },
  nudge: { title: "Kayıp ilanı", hint: "Uzun süre derse gitmezsen seni ararız" },
  events: { title: "Sınav ve ödev hatırlatması", hint: "Bir gün önce ve o sabah" },
  kampus: { title: "Kampüs", hint: "Gönderine yanıt ya da beğeni gelince" },
  bosluk: { title: "Boşluk", hint: "Masana biri oturunca ya da yazınca" },
};

export function readPrefs(meta: Record<string, unknown> | undefined | null): NotifyPrefs {
  const raw = (meta?.notif ?? {}) as Partial<NotifyPrefs>;
  return {
    pre: raw.pre !== false,
    morning: raw.morning !== false,
    weekly: raw.weekly !== false,
    nudge: raw.nudge !== false,
    events: raw.events !== false,
    kampus: raw.kampus !== false,
    bosluk: raw.bosluk !== false,
  };
}

/** Sınav haftası modu açık mı? (user_metadata.exam_until >= bugün) */
export function inExamMode(meta: Record<string, unknown> | undefined | null, today: string) {
  const until = typeof meta?.exam_until === "string" ? meta.exam_until : "";
  return until !== "" && until >= today;
}
