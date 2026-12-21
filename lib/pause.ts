// "Derslere ara ver": final haftası ve dönem arası için.
// Ara süresince "Derse gittin mi?", ders öncesi ve sabah bildirimleri gitmez; o günlerdeki dersler
// cevapsız ya da devamsız sayılmaz. Sınav ve ödev hatırlatmaları gitmeye devam eder.
// user_metadata.pauses içinde son birkaç ara tutulur (geçmiş günler de hesaptan düşsün diye).

import { termOf } from "./term";
import { shiftDate } from "./time";

export type Pause = { from: string; until: string }; // ikisi de dahil, "YYYY-MM-DD"

const DATE = /^\d{4}-\d{2}-\d{2}$/;
export const MAX_PAUSE_DAYS = 150;
const KEEP = 6;

export function readPauses(meta: Record<string, unknown> | undefined | null): Pause[] {
  const raw = meta?.pauses;
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (p): p is Pause =>
        !!p &&
        typeof p === "object" &&
        DATE.test(String((p as Pause).from)) &&
        DATE.test(String((p as Pause).until)) &&
        (p as Pause).from <= (p as Pause).until,
    )
    .map((p) => ({ from: p.from, until: p.until }));
}

export function isPausedOn(pauses: Pause[], date: string) {
  return pauses.some((p) => p.from <= date && date <= p.until);
}

/** Bugünü kapsayan ara (varsa) */
export function activePause(pauses: Pause[], today: string): Pause | null {
  return pauses.find((p) => p.from <= today && today <= p.until) ?? null;
}

/** Final ve dönem arası mevsimi: aranın önerildiği günler */
export function inBreakSeason(today: string) {
  const md = today.slice(5);
  return md >= "12-20" || md <= "02-10" || (md >= "05-25" && md <= "07-05");
}

/** "Yeni dönem başlayana kadar" için varsayılan son gün */
export function nextTermEve(today: string) {
  const t = termOf(today);
  const y = Number(today.slice(0, 4));
  if (t.season === "guz") return `${today.slice(5, 7) === "01" ? y : y + 1}-02-14`;
  return `${y}-09-14`;
}

export function daysBetween(a: string, b: string) {
  return Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 864e5);
}

/** Yeni ara: bugünden başlar; varsa bugünü kapsayan ara bununla değişir. */
export function withPause(pauses: Pause[], today: string, until: string): Pause[] {
  const rest = pauses.filter((p) => !(p.from <= today && today <= p.until));
  return [...rest, { from: today, until }].sort((a, b) => a.from.localeCompare(b.from)).slice(-KEEP);
}

/** Arayı bugün bitir: dünden sonrası açılır (bugün başlayan ara tamamen silinir). */
export function endPause(pauses: Pause[], today: string): Pause[] {
  const yesterday = shiftDate(today, -1).date;
  return pauses
    .map((p) => (p.from <= today && today <= p.until ? { ...p, until: yesterday } : p))
    .filter((p) => p.from <= p.until);
}

export function trDate(date: string) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
}
