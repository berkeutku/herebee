/**
 * HEREBEE sınav programı çözümleyicisi.
 *
 * Yapay zekâ KULLANMAZ. OCR'dan, PDF metin katmanından veya Excel hücrelerinden gelen konumlu
 * kelimelerde kullanıcının KENDİ derslerini arar; her dersin tarihini, saatini ve dersliğini
 * kurallarla (aynı satır → üstteki sütun başlığı → sol üstteki birleşik hücre) bulur.
 * Emin olamadığı alanı boş bırakır, kullanıcı onaylamadan hiçbir şey kaydedilmez.
 *
 * Tarayıcıya bağımlı değildir (saf TypeScript), bu yüzden test edilebilir.
 */

import { clean, findTimes, fold, groupLines, type Token } from "./core";

export type ExamKind = "vize" | "final" | "butunleme" | "quiz";

export type ExamCourse = { name: string; code: string | null };

export type ExamCandidate = {
  course: string;
  date: string | null; // YYYY-MM-DD
  time: string | null; // HH:MM
  place: string | null;
  /** Hangi satırdan çıkarıldı (kontrol için gösterilir) */
  source: string;
  /** Tarih/saat nereden bulundu: aynı satır, sütun başlığı, üstteki birleşik hücre */
  how: "satir" | "sutun" | "blok" | "yok";
};

export type ExamParse = {
  kind: ExamKind | null;
  candidates: ExamCandidate[];
  missing: string[]; // dosyada bulunamayan dersler
  datesFound: number;
};

/* ------------------------------- Tarih ------------------------------- */

const MONTHS: Record<string, number> = {
  ocak: 1,
  oca: 1,
  subat: 2,
  sub: 2,
  mart: 3,
  mar: 3,
  nisan: 4,
  nis: 4,
  mayis: 5,
  may: 5,
  haziran: 6,
  haz: 6,
  temmuz: 7,
  tem: 7,
  agustos: 8,
  agu: 8,
  eylul: 9,
  eyl: 9,
  ekim: 10,
  eki: 10,
  kasim: 11,
  kas: 11,
  aralik: 12,
  ara: 12,
};

const pad = (n: number) => String(n).padStart(2, "0");

function validDate(y: number, m: number, d: number) {
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCMonth() !== m - 1) return null;
  return `${y}-${pad(m)}-${pad(d)}`;
}

/** Yılı yazılmamış tarih: bugünden en fazla bir ay önce olabilir, yoksa gelecek yıl */
function withYear(m: number, d: number, today: string) {
  const y = Number(today.slice(0, 4));
  const iso = validDate(y, m, d);
  if (!iso) return null;
  const monthAgo = new Date(Date.UTC(y, Number(today.slice(5, 7)) - 1, Number(today.slice(8, 10)) - 31))
    .toISOString()
    .slice(0, 10);
  return iso < monthAgo ? validDate(y + 1, m, d) : iso;
}

const NUM_DATE = /(?<![\d.:/-])(\d{1,2})\s?[./-]\s?(\d{1,2})\s?[./-]\s?(\d{4}|\d{2})(?![\d:])/g;
const ISO_DATE = /(?<!\d)(20\d{2})-(\d{2})-(\d{2})(?!\d)/g;
const WORD_DATE = /(?<!\d)(\d{1,2})\s*([a-zçğıöşü]{3,8})\.?(?:\s*(20\d{2}))?/gi;

/** Metindeki tarihleri ve kapladıkları aralıkları döndürür. */
export function findDates(text: string, today: string): { iso: string; start: number; end: number }[] {
  const out: { iso: string; start: number; end: number }[] = [];
  const taken = (s: number, e: number) => out.some((o) => s < o.end && e > o.start);
  for (const m of text.matchAll(ISO_DATE)) {
    const iso = validDate(+m[1], +m[2], +m[3]);
    if (iso) out.push({ iso, start: m.index!, end: m.index! + m[0].length });
  }
  for (const m of text.matchAll(NUM_DATE)) {
    if (taken(m.index!, m.index! + m[0].length)) continue;
    const y = m[3].length === 2 ? 2000 + +m[3] : +m[3];
    const iso = validDate(y, +m[2], +m[1]);
    if (iso) out.push({ iso, start: m.index!, end: m.index! + m[0].length });
  }
  for (const m of text.matchAll(WORD_DATE)) {
    if (taken(m.index!, m.index! + m[0].length)) continue;
    const mon = MONTHS[fold(m[2])];
    if (!mon) continue;
    const iso = m[3] ? validDate(+m[3], mon, +m[1]) : withYear(mon, +m[1], today);
    if (iso) out.push({ iso, start: m.index!, end: m.index! + m[0].length });
  }
  return out.sort((a, b) => a.start - b.start);
}

/** Tarihleri çıkarıp saatleri arar ("12.01.2027" saat sanılmasın) */
function timesOf(text: string, today: string) {
  let t = text;
  for (const d of findDates(text, today)) t = t.slice(0, d.start) + " ".repeat(d.end - d.start) + t.slice(d.end);
  return findTimes(t).filter((x) => x >= "07:00" && x <= "22:59");
}

/* ------------------------------- Tür ------------------------------- */

/** Belgedeki ilk sınav türü ifadesi (başlıkta yazar) */
export function detectKind(text: string): ExamKind | null {
  const f = fold(text);
  const hits: [number, ExamKind][] = [];
  const at = (re: RegExp, k: ExamKind) => {
    const i = f.search(re);
    if (i >= 0) hits.push([i, k]);
  };
  at(/butunleme|but\.? sinav|tek ders/, "butunleme");
  at(/final|yariyil sonu|yy sonu|donem sonu|genel sinav/, "final");
  at(/vize|ara sinav|arasinav|midterm/, "vize");
  at(/\bquiz\b|kisa sinav/, "quiz");
  hits.sort((a, b) => a[0] - b[0]);
  return hits[0]?.[1] ?? null;
}

/* ------------------------------- Ders eşleştirme ------------------------------- */

const STOP = new Set(["ve", "ile", "i", "ii", "iii", "iv", "1", "2", "3", "4", "giris", "temelleri", "ders", "dersi"]);
const words = (s: string) =>
  fold(s)
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter(Boolean);
const keyOf = (s: string) => fold(s).replace(/[^a-z0-9]/g, "");

function near(a: string, b: string) {
  if (a === b) return true;
  if (a.length < 5 || b.length < 5 || Math.abs(a.length - b.length) > 1) return false;
  let diff = 0;
  for (let i = 0, j = 0; i < a.length && j < b.length; i++, j++) {
    if (a[i] === b[j]) continue;
    if (++diff > 1) return false;
    if (a.length > b.length) j--;
    else if (b.length > a.length) i--;
  }
  return true;
}

/**
 * Bir metin parçasının bir derse ne kadar benzediği (0-1).
 * Ders kodu birebir geçiyorsa 1; yoksa ders adının anlamlı kelimelerinin oranı.
 */
export function courseScore(text: string, c: ExamCourse): number {
  const key = keyOf(text);
  const code = c.code ? keyOf(c.code) : "";
  if (code.length >= 4 && key.includes(code)) return 1;
  const nameKey = keyOf(c.name);
  if (nameKey.length >= 6 && key.includes(nameKey)) return 1;
  const sig = words(c.name).filter((w) => !STOP.has(w));
  if (!sig.length) return 0;
  const have = words(text);
  const hit = sig.filter((w) => have.some((h) => near(h, w))).length;
  if (sig.length === 1) return hit && sig[0].length >= 5 ? 0.9 : 0;
  const r = hit / sig.length;
  return hit >= 2 && r >= 0.6 ? r : 0;
}

/* ------------------------------- Geometri ------------------------------- */

type Seg = { tokens: Token[]; text: string; x0: number; x1: number; y0: number; y1: number };
type Line = { segs: Seg[]; text: string; y: number; y0: number; y1: number };

const median = (a: number[]) => {
  const s = [...a].sort((x, y) => x - y);
  return s[Math.floor(s.length / 2)] ?? 0;
};

/** Satırları büyük boşluklardan sütun parçalarına böler */
function buildLines(tokens: Token[]): Line[] {
  const h = median(tokens.map((t) => t.y1 - t.y0)) || 10;
  return groupLines(tokens).map((l) => {
    const segs: Seg[] = [];
    for (const t of l) {
      const last = segs[segs.length - 1];
      if (last && t.x0 - last.x1 < h * 1.5) {
        last.tokens.push(t);
        last.x1 = Math.max(last.x1, t.x1);
        last.y0 = Math.min(last.y0, t.y0);
        last.y1 = Math.max(last.y1, t.y1);
      } else segs.push({ tokens: [t], text: "", x0: t.x0, x1: t.x1, y0: t.y0, y1: t.y1 });
    }
    segs.forEach((s) => (s.text = clean(s.tokens.map((t) => t.text).join(" "))));
    return {
      segs,
      text: segs.map((s) => s.text).join("  |  "),
      y: median(l.map((t) => (t.y0 + t.y1) / 2)),
      y0: Math.min(...l.map((t) => t.y0)),
      y1: Math.max(...l.map((t) => t.y1)),
    };
  });
}

const overlap = (a: { x0: number; x1: number }, b: { x0: number; x1: number }) =>
  Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0;

const ROOM_WORD = /\b((?:amfi|derslik|salon|lab(?:oratuvar[ıi]?)?|s[ıi]n[ıi]f|blok)\s*[-.:]?\s*[A-Z0-9][\w-]{0,5})/i;
// "B302", "B-202", "B-302/B307" (boşluklu "YB 328" ders kodudur, derslik sayılmaz)
const ROOM_ONE = "[A-ZÇĞİÖŞÜ]{1,2}-?\\d{2,3}[A-Z]?";
const ROOM_CODE = new RegExp(`(?<![\\wÇĞİÖŞÜçğıöşü-])(${ROOM_ONE}(?:\\s*/\\s*${ROOM_ONE})*)(?![\\wçğıöşü])`);

function roomIn(text: string, codes: Set<string>, today: string): string | null {
  // Tarih ve saatler derslik sanılmasın ("GS 03.04.2026", "10.00")
  let t = text;
  for (const d of findDates(text, today)) t = t.slice(0, d.start) + " ".repeat(d.end - d.start) + t.slice(d.end);
  t = t.replace(/\b\d{1,2}[:.]\d{2}\b/g, " ");
  const w = t.match(ROOM_WORD);
  if (w) return clean(w[1].replace(/^derslik\s*[-.:]?\s*/i, "")) || null;
  const m = t.match(ROOM_CODE);
  if (m && !codes.has(keyOf(m[1]))) return clean(m[1].replace(/\s*\/\s*/g, " / "));
  return null;
}

/* ------------------------------- Ana çözümleme ------------------------------- */

/**
 * Konumlu kelimelerden (her sayfa ayrı dizi) kullanıcının derslerinin sınavlarını çıkarır.
 * today: YYYY-MM-DD (yılı yazılmamış tarihleri tamamlamak için)
 */
export function parseExams(pages: Token[][], courses: ExamCourse[], today: string): ExamParse {
  const codes = new Set(courses.map((c) => (c.code ? keyOf(c.code) : "")).filter(Boolean));
  const candidates: ExamCandidate[] = [];
  const scores = new Map<ExamCandidate, number>();
  let allText = "";
  let datesFound = 0;

  for (const tokens of pages) {
    if (!tokens.length) continue;
    const lines = buildLines(tokens);
    const h = median(tokens.map((t) => t.y1 - t.y0)) || 10;
    allText += lines.map((l) => l.text).join("\n") + "\n";
    // Her parçadaki tarih ve saatler (konumlarıyla)
    const dated = lines.map((l) =>
      l.segs.map((s) => ({ s, dates: findDates(s.text, today), times: timesOf(s.text, today) })),
    );
    datesFound += dated.flat().reduce((n, d) => n + d.dates.length, 0);

    lines.forEach((line, li) => {
      // Bu satırdaki ders geçişleri: her parça için en iyi ders
      const mentions: { course: ExamCourse; seg: Seg; si: number; extra: Seg[]; score: number }[] = [];
      line.segs.forEach((seg, si) => {
        let best: { c: ExamCourse; sc: number } | null = null;
        for (const c of courses) {
          const sc = courseScore(seg.text, c);
          if (sc > 0 && (!best || sc > best.sc)) best = { c, sc };
        }
        if (!best) return;
        // Aynı ders satırda iki parçada geçebilir (kod + ad): ilk parça konum, birleşik metin derslik için
        const same = mentions.find((x) => x.course === best!.c);
        if (same) {
          same.extra.push(seg);
          same.score = Math.max(same.score, best.sc);
        } else mentions.push({ course: best.c, seg, si, extra: [], score: best.sc });
      });
      if (!mentions.length) return;

      const row = dated[li];
      const rowDates = row.flatMap((d, si) => d.dates.map((x) => ({ iso: x.iso, si })));
      const rowTimes = row.flatMap((d, si) => d.times.map((t) => ({ t, si })));

      for (const m of mentions) {
        let date: string | null = null;
        let time: string | null = null;
        let how: ExamCandidate["how"] = "yok";
        let blockLine = -1;

        // 1) Aynı satır: tek tarih varsa o; birden fazlaysa derse en yakın (önce soldaki)
        const distinct = [...new Set(rowDates.map((d) => d.iso))];
        if (distinct.length === 1) date = distinct[0];
        else if (distinct.length > 1 && mentions.length === 1) {
          const left = rowDates.filter((d) => d.si <= m.si);
          date = (left.length ? left[left.length - 1] : rowDates[0]).iso;
        }
        if (date) how = "satir";

        // 2) Sütun başlığı: yukarıda, dersin sütunuyla çakışan en yakın tarih
        if (!date) {
          for (let k = li - 1; k >= 0 && !date; k--) {
            const hit = dated[k].find((d) => d.dates.length === 1 && overlap(d.s, m.seg));
            if (hit) {
              date = hit.dates[0].iso;
              how = "sutun";
            }
          }
        }
        // 3) Sol üstteki birleşik hücre (gün bloğu): yukarıda, dersin solunda başlayan en yakın tarih
        if (!date) {
          for (let k = li - 1; k >= 0 && !date; k--) {
            const hit = dated[k].find((d) => d.dates.length >= 1 && d.s.x0 < m.seg.x0);
            if (hit) {
              date = hit.dates[0].iso;
              how = "blok";
              blockLine = k;
            }
          }
        }

        // Saat: aynı satırda (önce soldaki), yoksa sütun başlığında, yoksa bloğun içinde
        const left = rowTimes.filter((t) => t.si <= m.si);
        if (left.length) {
          // "10:00 - 11:30": başlangıç saati, aynı parçada iki saat varsa ilki
          const lastSi = left[left.length - 1].si;
          time = left.find((t) => t.si === lastSi)!.t;
        } else if (rowTimes.length && mentions.length === 1) time = rowTimes[0].t;
        if (!time) {
          for (let k = li - 1; k >= 0 && !time; k--) {
            const hit = dated[k].find((d) => d.times.length >= 1 && !d.dates.length && overlap(d.s, m.seg));
            if (hit) time = hit.times[0];
            if (k <= blockLine) break;
          }
        }
        // Hücrede yazı iki satırsa saat (satır başlığı) dersin bir üst/alt satırına düşer: yakın satırda, solda
        if (!time) {
          let bestDy = Infinity;
          for (let k = Math.max(0, li - 2); k <= Math.min(lines.length - 1, li + 2); k++) {
            const dy = Math.abs(lines[k].y - line.y);
            if (k === li || dy > h * 1.8 || dy >= bestDy) continue;
            const hit = dated[k].find((d) => d.times.length >= 1 && !d.dates.length && d.s.x1 <= m.seg.x0 + h);
            if (hit) {
              time = hit.times[0];
              bestDy = dy;
            }
          }
        }
        if (!time && blockLine >= 0) {
          for (let k = li - 1; k >= blockLine && !time; k--) {
            const hit = dated[k].find((d) => d.times.length >= 1 && d.s.x0 < m.seg.x0);
            if (hit) time = hit.times[0];
          }
        }

        // Derslik: dersin kendi parçasında, yoksa satırda tek ders varsa satırın kalanında
        // Hücrenin alt satırı ("Sistemleri (A101)") da dersin parçasıdır
        const below = lines
          .slice(li + 1, li + 4)
          .filter((l) => l.y - line.y <= h * 1.8)
          .flatMap((l) => l.segs.filter((sg) => overlap(sg, m.seg)));
        const mine = [m.seg, ...m.extra, ...below.filter((s) => !courses.some((c) => courseScore(s.text, c) >= 0.6))];
        const own = roomIn(mine.map((s) => s.text).join("  "), codes, today);
        const place =
          own ??
          (mentions.length === 1
            ? roomIn(
                line.segs
                  .filter((s) => !mine.includes(s))
                  .map((s) => s.text)
                  .join("  "),
                codes,
                today,
              )
            : null);

        const cand: ExamCandidate = {
          course: m.course.name,
          date,
          time,
          place: place && place.length <= 40 ? place : null,
          source: line.text.slice(0, 160),
          how,
        };
        candidates.push(cand);
        scores.set(cand, m.score);
      }
    });
  }

  // Bir ders bir yerde tam adı ya da koduyla geçiyorsa, benzer adlı başka satırlar elenir
  // ("Business Process Management" varken "E-Business Management" satırı alınmaz)
  const bestScore = new Map<string, number>();
  for (const c of candidates) bestScore.set(c.course, Math.max(bestScore.get(c.course) ?? 0, scores.get(c) ?? 0));
  const strong = candidates.filter((c) => (scores.get(c) ?? 0) >= (bestScore.get(c.course) ?? 0) - 0.001);

  // Aynı ders + tarih tekrarlarını birleştir (en dolu olan kalır)
  const fill = (c: ExamCandidate) => (c.date ? 4 : 0) + (c.time ? 2 : 0) + (c.place ? 1 : 0);
  const byKey = new Map<string, ExamCandidate>();
  for (const c of strong) {
    const k = `${c.course}|${c.date ?? "?"}`;
    const prev = byKey.get(k);
    if (!prev || fill(c) > fill(prev)) byKey.set(k, c);
  }
  let list = [...byKey.values()];
  // Tarihi bulunan bir geçişi olan dersin tarihsiz geçişleri gereksiz
  const datedCourses = new Set(list.filter((c) => c.date).map((c) => c.course));
  list = list.filter((c) => c.date || !datedCourses.has(c.course));
  list.sort((a, b) => (a.date ?? "9999").localeCompare(b.date ?? "9999") || (a.time ?? "").localeCompare(b.time ?? ""));

  const found = new Set(list.map((c) => c.course));
  return {
    kind: detectKind(allText),
    candidates: list,
    missing: [...new Set(courses.map((c) => c.name))].filter((n) => !found.has(n)),
    datesFound,
  };
}

/** Excel / CSV hücreleri konumlu kelimelere: her hücre bir parça (sütunlar arası geniş boşluk) */
export function cellsToTokens(cells: { r: number; c: number; colSpan?: number; text: string }[]): Token[] {
  return cells
    .filter((c) => c.text.trim())
    .map((c) => ({
      text: c.text.replace(/\s+/g, " ").trim(),
      x0: c.c * 200,
      x1: (c.c + (c.colSpan ?? 1)) * 200 - 100,
      y0: c.r * 40,
      y1: c.r * 40 + 14,
      conf: 100,
    }));
}
