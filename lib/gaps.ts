// BOŞLUK: iki ders arasındaki boş zaman. Buradaki her şey hem sunucuda hem tarayıcıda kullanılabilir.
import { isHolidayClass } from "./holidays";
import { timeToMinutes } from "./time";
import type { Course } from "./types";

/** Bundan kısa aralar (teneffüs) boşluk sayılmaz */
export const MIN_GAP = 30;
/** Bir masaya oturmak için en az bu kadar ortak dakika kalmalı */
export const MIN_OVERLAP = 20;

export type Gap = {
  /** Boşluğun gerçek başlangıcı ve bitişi (dakika) */
  from: number;
  to: number;
  /** Boşluk şu an sürüyor mu */
  now: boolean;
  /** Boşluktan sonraki ders */
  nextCourse: string;
};

export const ACTIVITIES = [
  { id: "kahve", label: "Kahve" },
  { id: "ders", label: "Ders çalışma" },
  { id: "yemek", label: "Yemek" },
  { id: "oyun", label: "Oyun" },
] as const;
export type ActivityId = (typeof ACTIVITIES)[number]["id"];
export const activityLabel = (id: string) => ACTIVITIES.find((a) => a.id === id)?.label ?? "Masa";

/** Buluşma yerleri: yalnızca kampüsün herkese açık yerleri. Serbest yazı bilerek yok. */
export const PLACES = [
  "Kantin",
  "Yemekhane",
  "Kütüphane önü",
  "Kampüs kafesi",
  "Kampüs bahçesi",
  "Spor alanı",
] as const;

export const REPORT_REASONS = [
  { id: "taciz", label: "Taciz ya da rahatsız edici davranış" },
  { id: "hakaret", label: "Hakaret ya da tehdit" },
  { id: "ogrenci-degil", label: "Öğrenci değil gibi" },
  { id: "diger", label: "Başka bir sorun" },
] as const;

/** 810 -> "13.30" */
export const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}.${String(m % 60).padStart(2, "0")}`;

/**
 * Bugünün henüz bitmemiş boşlukları. Çakışan dersler birleştirilir; tatile denk gelen ve
 * "ders yapılmadı" denen dersler yok sayılır.
 */
export function todayGaps(
  courses: Course[],
  now: { date: string; weekday: number; minutes: number },
  cancelledSlots: Set<string> = new Set(),
): Gap[] {
  const list = courses
    .flatMap((c) =>
      c.hb_slots.map((s) => ({
        name: c.name,
        id: s.id,
        day: s.weekday,
        a: timeToMinutes(s.start_time),
        b: timeToMinutes(s.end_time),
      })),
    )
    .filter((s) => s.day === now.weekday && !cancelledSlots.has(s.id) && !isHolidayClass(now.date, s.a))
    .sort((x, y) => x.a - y.a);
  const gaps: Gap[] = [];
  let end = -1;
  for (const s of list) {
    if (end >= 0 && s.a - end >= MIN_GAP && s.a - now.minutes >= MIN_OVERLAP)
      gaps.push({ from: end, to: s.a, now: end <= now.minutes, nextCourse: s.name });
    end = Math.max(end, s.b);
  }
  return gaps;
}
