/**
 * HEREBEE ders programı çözümleyicisi.
 *
 * Yapay zekâ / dil modeli KULLANMAZ. OCR'dan, PDF metin katmanından veya Excel hücrelerinden
 * gelen ham metni, kurallara dayalı kendi algoritmamızla gün / saat / ders / derslik /
 * öğretim elemanı alanlarına ayırır. Emin olamadığı alanı tahmin etmez; "kontrol et" ya da
 * "eksik" olarak işaretler.
 *
 * Bu dosya tarayıcıya bağımlı değildir (saf TypeScript), bu yüzden test edilebilir.
 */

/* =========================== Temel tipler =========================== */

/** Konumlu metin parçası (OCR kelimesi ya da PDF metin parçası). Koordinatlar piksel, sol üst köşe orijin. */
export type Token = { text: string; x0: number; y0: number; x1: number; y1: number; conf: number };

/** Tablo hücresi. Birleştirilmiş hücrelerde yalnızca ana hücre tutulur (rowSpan/colSpan ile). */
export type Cell = {
  r: number;
  c: number;
  rowSpan: number;
  colSpan: number;
  text: string;
  conf: number;
  /** Hücre görüntüdeki dolgulu bir kutudan geldi: süresi kutunun boyundan biliniyor */
  boxed?: boolean;
};

export type Grid = { rows: number; cols: number; cells: Cell[] };

export type FieldState = "ok" | "check" | "missing";

export type ParsedSlot = {
  weekday: number | null; // 1 = Pazartesi
  start: string | null; // "09:00"
  end: string | null;
  room: string | null;
  state: { weekday: FieldState; start: FieldState; end: FieldState; room: FieldState };
  notes: string[];
};

export type ParsedCourse = {
  name: string;
  code: string | null;
  instructor: string | null;
  nameState: FieldState;
  slots: ParsedSlot[];
};

export type ParseMethod =
  | "tablo-cizgileri"
  | "tablo-hizalama"
  | "liste"
  | "excel-tablo"
  | "excel-liste"
  | "sinif-sutunlu";

export type GradeColumn = { grade: number; label: string };

export type ParseResult = {
  method: ParseMethod;
  courses: ParsedCourse[];
  /** Tablo eşleştirme değerlendirmesi (OCR kalitesinden ayrı) */
  match: {
    daysFound: number[];
    timeRows: number;
    cellsRead: number;
    cellsUnclear: number;
  };
  warnings: string[];
  /** Bölüm programı: her sütun bir sınıf. Kullanıcı kendi sınıfını seçer. */
  grades?: GradeColumn[];
  grade?: number | null;
};

/* =========================== Metin yardımcıları =========================== */

/** Türkçe karakterleri sadeleştirip küçük harfe çevirir: "Çarşamba" → "carsamba" */
export function fold(s: string) {
  return s
    .toLocaleLowerCase("tr-TR")
    .replace(/ç/g, "c")
    .replace(/ğ/g, "g")
    .replace(/[ıî]/g, "i")
    .replace(/ö/g, "o")
    .replace(/ş/g, "s")
    .replace(/[üû]/g, "u")
    .replace(/â/g, "a");
}

export function clean(s: string) {
  return s
    .replace(/[|¦_~`"“”«»]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function levenshtein(a: string, b: string) {
  const m = a.length;
  const n = b.length;
  const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}

const DAY_FULL = ["pazartesi", "sali", "carsamba", "persembe", "cuma", "cumartesi", "pazar"];
const DAY_ALIASES: Record<string, number> = {
  pazartesi: 1, pzt: 1, pts: 1, pzts: 1, pazt: 1, monday: 1, mon: 1,
  sali: 2, sal: 2, sl: 2, tuesday: 2, tue: 2, tues: 2,
  carsamba: 3, car: 3, crs: 3, cars: 3, crsb: 3, wednesday: 3, wed: 3,
  persembe: 4, per: 4, prs: 4, pers: 4, prsb: 4, thursday: 4, thu: 4, thur: 4,
  cuma: 5, cum: 5, cm: 5, friday: 5, fri: 5,
  cumartesi: 6, cmt: 6, cts: 6, cumt: 6, saturday: 6, sat: 6,
  pazar: 7, paz: 7, pzr: 7, sunday: 7, sun: 7,
};

/** Tek kelimeyi güne çevirir (OCR hatalarına küçük tolerans). Bulamazsa null. */
export function matchDay(word: string): number | null {
  const f = fold(word).replace(/[^a-z]/g, "");
  if (!f) return null;
  if (DAY_ALIASES[f] !== undefined) return DAY_ALIASES[f];
  if (f.length < 5) return null;
  let best: number | null = null;
  let bestD = 99;
  DAY_FULL.forEach((full, i) => {
    const d = levenshtein(f, full);
    const tol = full.length >= 8 ? 2 : 1;
    if (d <= tol && d < bestD) {
      bestD = d;
      best = i + 1;
    }
  });
  return best;
}

/** Metnin başındaki gün adı (hücre başlığı "Pazartesi 15.09" gibi olabilir). */
export function dayOfText(text: string): number | null {
  const words = clean(text).split(/[\s,/()-]+/).filter(Boolean);
  if (words.length === 0) return null;
  // Başlık hücresinde gün dışında en fazla 2 kısa ek (tarih vb.) olabilir
  const d = matchDay(words[0]);
  if (d !== null && words.length <= 3) return d;
  return null;
}

/** OCR'ın saatlerde sık yaptığı hataları düzeltir: O→0, l/I→1 (yalnızca rakam ağırlıklı parçalarda). */
function fixDigits(s: string) {
  return s.replace(/[0-9OolIS|]{1,2}\s?[:.;,]\s?[0-9OolIS|]{2}/g, (m) =>
    m.replace(/[Oo]/g, "0").replace(/[lI|]/g, "1").replace(/S/g, "5"),
  );
}

const TIME_RE = /(?<![\d:.])([01]?\d|2[0-3])\s?[:.;,]\s?([0-5]\d)(?![\d]|[.]\d)/g;

/** Metindeki saatleri sırayla döndürür: "08.30-09:15" → ["08:30","09:15"] */
export function findTimes(text: string): string[] {
  const out: string[] = [];
  for (const m of fixDigits(text).matchAll(TIME_RE)) {
    out.push(`${m[1].padStart(2, "0")}:${m[2]}`);
  }
  return out;
}

export const toMin = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};

/**
 * Başlangıç bitişten sonraysa OCR büyük olasılıkla 0'ı 1 okumuştur ("19:25-10:10" → "09:25").
 * Yalnızca bu tek ve güvenli düzeltme yapılır; başka bir şey tahmin edilmez.
 */
export function fixRange(times: string[]): string[] {
  if (times.length >= 2 && toMin(times[0]) >= toMin(times[1]) && times[0].startsWith("1")) {
    const alt = `0${times[0].slice(1)}`;
    if (toMin(alt) < toMin(times[1])) return [alt, ...times.slice(1)];
  }
  // OCR saatteki 1'i 2 ya da 7 okuyabiliyor ("11:00" → "22:00"). Başlangıç bitişten sonraysa,
  // saat hanelerindeki bu karışıklıkları düzeltip makul süreli (20 dk - 4 saat) tek bir seçenek arıyoruz.
  if (times.length >= 2 && toMin(times[0]) >= toMin(times[1])) {
    const [h, m] = times[0].split(":");
    const opts = (ch: string) => (ch === "2" || ch === "7" || ch === "4" ? [ch, "1"] : [ch]);
    const found = new Set<string>();
    for (const a of opts(h[0]))
      for (const b of opts(h[1])) {
        const t = `${a}${b}:${m}`;
        const d = toMin(times[1]) - toMin(t);
        if (Number(a + b) < 24 && d >= 20 && d <= 240) found.add(t);
      }
    if (found.size === 1) return [[...found][0], ...times.slice(1)];
  }
  return times;
}

/** Hücre yalnızca saat / ders sırası mı içeriyor? (zaman başlığı hücresi) */
function isTimeLabel(text: string) {
  const times = findTimes(text);
  if (times.length === 0) return false;
  const rest = fixDigits(text)
    .replace(TIME_RE, "")
    .replace(/\b(ders|saat|saati|\d+\.?)\b/gi, "")
    .replace(/[^A-Za-zÇĞİÖŞÜçğıöşü]/g, "");
  return rest.length <= 3;
}

/* =========================== Hücre içeriği çözümleme =========================== */

// Not: JavaScript'te \b Türkçe harfleri (Ö, ç...) tanımıyor; bu yüzden harf sınırlarını elle yazıyoruz.
const L = "A-Za-zÇĞİÖŞÜçğıöşüÂâÎîÛû";
const TITLE_RE = new RegExp(
  `(?<![${L}])(prof|doç|doc|dr|öğr|ogr|ögr|arş|ars|okt|uzm|öğretim|ogretim)(?![${L}])\\.?|(?<![${L}])(hoca|eğitmen|egitmen)\\s*:`,
  "i",
);
const CODE_RE = new RegExp(`(?<![${L}\\d])([A-ZÇĞİÖŞÜ]{2,5})\\s?-?\\s?(\\d{3,4}[A-Z]?)(?![${L}\\d])`);
const ROOM_WORD_RE = new RegExp(
  `(?<![${L}])(derslik|sınıf|sinif|salon|amfi|amfisi|lab|laboratuvar[ıi]?|atölye|atolye|konferans|seminer|uzaktan|online|çevrim\\s?içi|cevrim\\s?ici|uzem|blok)(?![${L}])`,
  "i",
);
const ROOM_CODE_RE = new RegExp(
  `(?<![${L}\\d])([A-ZÇĞİÖŞÜ]{1,2}\\d?\\s?-\\s?\\d{1,4}[A-Z]?|[A-ZÇĞİÖŞÜ]\\d{2,4}[A-Z]?|[A-Z]{1,2}\\s\\d{2,4})(?![${L}\\d])`,
);
/** "(B-202)" satırının OCR hali: "(8-202)" / "18-202)" */
const OCR_ROOM_RE = /^\s*[(1]?8\s?-\s?(\d{2,4}[A-Z]?)\)\s*$/;
const GROUP_RE = new RegExp(`(?<![${L}])(gr(up)?|şube|sube|grup)\\.?\\s?\\d+(?!\\d)`, "i");

export type CellContent = {
  name: string | null;
  code: string | null;
  room: string | null;
  instructor: string | null;
  notes: string[];
};

/**
 * OCR'ın sık yaptığı, anlamı değiştirmeyen karakter karışıklıklarını düzeltir:
 *  - Romen rakamları: "ll" / "Il" / "lll" → "II" / "III"
 *  - Ders kodunun harf kısmındaki rakamlar: "1ST202" → "IST202", "Y8S301" → "YBS301"
 */
const TITLE_FIX: Record<string, string> = {
  "Prot.": "Prof.",
  "Prof,": "Prof.",
  "Doc.": "Doç.",
  "Dog.": "Doç.",
  "Ogr.": "Öğr.",
  "Öğr,": "Öğr.",
  "Gor.": "Gör.",
  "Gör,": "Gör.",
  "Uyesi": "Üyesi",
  "Ükt.": "Okt.",
};

const TITLES = ["Prof.", "Doç.", "Öğr.", "Gör.", "Arş.", "Okt.", "Uzm."];
/** "Daç." → "Doç.", "Ör." → "Öğr.": noktalı kısa kelime bir unvana tek harf uzaklıktaysa */
function fuzzyTitle(w: string) {
  if (!/^\p{L}{2,4}\.$/u.test(w) || TITLES.includes(w) || w === "Dr.") return null;
  const hit = TITLES.filter((t) => levenshtein(fold(t), fold(w)) <= 1);
  return hit.length === 1 ? hit[0] : null;
}

export function fixOcrWords(line: string) {
  return line
    .split(" ")
    .map((w, i, arr) => {
      const rom = w.replace(/[!|:;.,]+$/, (t) => (i === arr.length - 1 ? t.replace(/[^!|]/g, "") : t));
      if (i > 0 && /^[lI|!]{1,3}$|^I[li]{1,2}$|^l[iI]$/.test(rom) && (i === arr.length - 1 || arr[i + 1]?.length > 2)) return "I".repeat(rom.length);
      // Unvan kısaltmalarının sık OCR hataları
      const title = TITLE_FIX[w] ?? fuzzyTitle(w);
      if (title) return title;
      // "Labi" / "Lab1" → "Lab 1"
      const lab = w.match(/^(Lab|Amfi|Derslik|Salon)([1-9il|])[il|!]?$/);
      if (lab) return `${lab[1]} ${/\d/.test(lab[2]) ? lab[2] : "1"}`;
      const m = w.match(/^([0-9A-Za-zÇĞİÖŞÜ]{2,5})(\d{3,4}[A-Z]?)$/);
      if (m && /[A-ZÇĞİÖŞÜ]/.test(m[1]) && /[0-9a-z]/.test(m[1]) && !/[a-z]{2}/.test(m[1])) {
        const letters = m[1].replace(/1/g, "I").replace(/0/g, "O").replace(/5/g, "S").replace(/8/g, "B").toUpperCase();
        if (/^[A-ZÇĞİÖŞÜ]+$/.test(letters)) return letters + m[2];
      }
      return w;
    })
    .join(" ")
    // Satır başındaki küçük harf (çoğunlukla "İ" → "i" okuması): ders adları büyük harfle başlar
    .replace(/^([a-zçğıöşü])(?=[\p{L}]{3})/u, (c) => c.toLocaleUpperCase("tr"));
}

/** Bir hücredeki (veya liste satırındaki) metni ders adı / kod / derslik / hoca olarak ayırır. */
/**
 * Ders adının başındaki/sonundaki OCR kırıntılarını atar: "r Bİ Yazılım" → "Yazılım", "Mühendisliği:5" → "Mühendisliği".
 * "İş Sağlığı" gibi gerçek kısa kelimeler korunur (büyük harf + küçük harf).
 */
export function stripJunk(name: string) {
  const words = name.split(" ").map((w) => w.replace(/[:;|]\d*$/, ""));
  while (words.length > 1) {
    const w = words[0];
    const junk = w.length <= 2 && (/^[a-zçğıöşü]/.test(w) || /^\p{Lu}{2}$/u.test(w) || /[^\p{L}]/u.test(w.replace(/\.$/, "")) || w.endsWith("."));
    if (!junk) break;
    words.shift();
  }
  return words.filter(Boolean).join(" ");
}

export function parseCellText(raw: string): CellContent {
  const notes: string[] = [];
  let lines = raw
    .split(/\n+/)
    // Satır sonundaki "|" / "l" çoğunlukla Romen rakamı I'dır ("Matematik |"); temizlikte silinmeden önce düzelt
    .map((l) => clean(l.replace(/(\p{L})\s+([|!]{1,3})\s*$/u, (_m, a: string, b: string) => `${a} ${"I".repeat(b.length)}`)))
    // Dar hücrelerde tek başına kalan Romen rakamı ("II") bir önceki satırın devamıdır
    .reduce<string[]>((acc, l) => {
      if (acc.length && /^(I{1,3}|IV|V|VI{0,3}|[lI|]{2,3})$/.test(l)) acc[acc.length - 1] += ` ${l.replace(/[l|]/g, "I")}`;
      else acc.push(l);
      return acc;
    }, [])
    .map((l) => fixOcrWords(l))
    .filter((l) => l && (/\p{L}/u.test(l) || OCR_ROOM_RE.test(l))) // harf içermeyen satırlar (çizgi, sayı) gürültüdür
    // "ki", "!" gibi kırıntılar (ama "B-204", "Z12" gibi derslik/kod satırları değil)
    .filter((l, _i, all) => all.length === 1 || (l.match(/\p{L}/gu)?.length ?? 0) > 2 || ROOM_CODE_RE.test(l) || CODE_RE.test(l) || OCR_ROOM_RE.test(l));

  let instructor: string | null = null;
  let room: string | null = null;
  let code: string | null = null;

  // Öğretim elemanı: unvanla başlayan satır ya da satır içindeki "Dr. ..." kısmı
  {
    const out: string[] = [];
    let after = false; // öğretim elemanı satırından sonrayız
    for (const l of lines) {
      const m = l.match(TITLE_RE);
      if (m && m.index !== undefined && !instructor) {
        const before = clean(l.slice(0, m.index));
        instructor = clean(l.slice(m.index).replace(/^(hoca|eğitmen|egitmen)\s*:\s*/i, ""));
        if (before) out.push(before);
        after = true;
        continue;
      }
      // Dar hücrelerde isim alt satıra kayar ("Dr. Öğr." / "Üyesi Ayşe Yılmaz"): yalnızca büyük harfle
      // başlayan 1-3 kelimelik satırlar, öğretim elemanından hemen sonra geliyorsa isme eklenir
      if (after && instructor && /^(\p{Lu}[\p{Ll}.]*\s?){1,3}$/u.test(l) && !ROOM_CODE_RE.test(l) && !ROOM_WORD_RE.test(l)) {
        instructor = clean(`${instructor} ${l}`);
        continue;
      }
      after = false;
      out.push(l);
    }
    lines = out;
  }

  // Derslik: "Derslik: B-204", "(B-204)", "Amfi 3", "Z-12"
  lines = lines.flatMap((l) => {
    if (room) return [l];
    const labeled = l.match(/(derslik|sınıf|sinif|yer|salon)\s*:\s*(.+)$/i);
    if (labeled) {
      room = clean(labeled[2]);
      const before = clean(l.slice(0, labeled.index));
      return before ? [before] : [];
    }
    // "(B-202)" OCR'da "(8-202)" ya da "18-202)" okunabiliyor: parantezli, rakamla başlayan derslik
    const ocrRoom = l.match(OCR_ROOM_RE);
    if (ocrRoom) {
      room = `B-${ocrRoom[1]}`;
      notes.push(`Derslik "${clean(l)}" okundu, "${room}" olarak düzeltildi. Kontrol et.`);
      return [];
    }
    const paren = l.match(/\(([^)]{1,20})\)/);
    if (paren && (ROOM_CODE_RE.test(paren[1]) || ROOM_WORD_RE.test(paren[1]))) {
      room = clean(paren[1]);
      const rest = clean(l.replace(paren[0], " "));
      return rest ? [rest] : [];
    }
    return [l];
  });
  // Derslik kelimesi (Amfi, Lab...): önce ilk satır dışındakilere bak ("Fizik Laboratuvarı" adı,
  // "Fizik Lab" dersliktir). İlk satır dışındaki kısa bir satır derslik içeriyorsa satırın tamamı dersliktir
  // ("Bilgisayar Lab 3").
  if (!room) {
    const wordRe = new RegExp(`${ROOM_WORD_RE.source}\\s*[-:]?\\s*([A-Z0-9][\\w-]{0,6})?`, "i");
    const order = lines.length > 1 ? [...lines.keys()].slice(1).concat(0) : [0];
    for (const i of order) {
      const l = lines[i];
      const w = l?.match(wordRe);
      if (!w || w.index === undefined) continue;
      if (i > 0 && l.length <= 24) {
        room = l;
        lines = lines.filter((_x, k) => k !== i);
        break;
      }
      if (l.length < 24 || w.index > 0) {
        room = clean(w[0]);
        const rest = clean(l.slice(0, w.index) + " " + l.slice(w.index + w[0].length));
        lines = lines.flatMap((x, k) => (k === i ? (rest ? [rest] : []) : [x]));
        break;
      }
    }
  }

  // Ders kodu
  lines = lines.flatMap((l) => {
    if (code) return [l];
    const m = l.match(CODE_RE);
    if (m && m.index !== undefined) {
      code = `${m[1]}${m[2]}`.replace(/\s/g, "");
      const rest = clean(l.slice(0, m.index) + " " + l.slice(m.index + m[0].length)).replace(/^[-–:,.\s]+|[-–:,.\s]+$/g, "");
      return rest ? [rest] : [];
    }
    return [l];
  });

  // Kalan satırlarda derslik kodu (B-204 gibi) tek başına duruyorsa
  if (!room) {
    lines = lines.flatMap((l) => {
      if (room) return [l];
      const m = l.match(ROOM_CODE_RE);
      if (m && m.index !== undefined && (l.length <= 10 || m.index + m[0].length >= l.length - 1)) {
        room = clean(m[0]).replace(/\s?-\s?/, "-");
        const rest = clean(l.slice(0, m.index) + " " + l.slice(m.index + m[0].length));
        return rest ? [rest] : [];
      }
      return [l];
    });
  }

  // Grup / şube bilgisi not olarak
  lines = lines.map((l) => {
    const g = l.match(GROUP_RE);
    if (g) {
      notes.push(clean(g[0]));
      return clean(l.replace(g[0], " "));
    }
    return l;
  });

  const name = stripJunk(clean(lines.join(" ").replace(/\s[-–]\s*$/, "").replace(/^[-–:,.\s]+|[-–:,.\s]+$/g, "")));
  return {
    name: name.length >= 2 && /[A-Za-zÇĞİÖŞÜçğıöşü]{2}/.test(name) ? name : null,
    code,
    room,
    instructor,
    notes,
  };
}

/* =========================== Tablo analizi =========================== */

function gridIndex(g: Grid) {
  const at: (Cell | undefined)[][] = Array.from({ length: g.rows }, () => Array(g.cols).fill(undefined));
  for (const cell of g.cells)
    for (let r = cell.r; r < Math.min(g.rows, cell.r + cell.rowSpan); r++)
      for (let c = cell.c; c < Math.min(g.cols, cell.c + cell.colSpan); c++) at[r][c] = cell;
  return at;
}

type Axis = { index: number; hits: Map<number, number> }; // satır/sütun no → gün ya da (hücre konumu → zaman)

/**
 * Izgarayı çözümler: gün başlıklarını ve saat etiketlerini bulur, hücreleri derse çevirir.
 * Günler sütunda + saatler satırda ya da tam tersi düzenleri destekler.
 */
export function analyzeGrid(g: Grid, method: ParseMethod, lowConf = 60): ParseResult | null {
  const at = gridIndex(g);
  const text = (r: number, c: number) => at[r]?.[c]?.text ?? "";

  // Gün başlıklarını içeren en iyi satır / sütun
  const bestDayRow = (() => {
    let best: Axis | null = null;
    for (let r = 0; r < g.rows; r++) {
      const hits = new Map<number, number>();
      for (let c = 0; c < g.cols; c++) {
        const d = dayOfText(text(r, c));
        if (d !== null && !hits.has(c) && ![...hits.values()].includes(d)) hits.set(c, d);
      }
      if (hits.size >= 2 && (!best || hits.size > best.hits.size)) best = { index: r, hits };
    }
    return best;
  })();
  const bestDayCol = (() => {
    let best: Axis | null = null;
    for (let c = 0; c < g.cols; c++) {
      const hits = new Map<number, number>();
      for (let r = 0; r < g.rows; r++) {
        const d = dayOfText(text(r, c));
        if (d !== null && !hits.has(r) && ![...hits.values()].includes(d)) hits.set(r, d);
      }
      if (hits.size >= 2 && (!best || hits.size > best.hits.size)) best = { index: c, hits };
    }
    return best;
  })();

  // Saat etiketlerini içeren sütun / satır
  const timeColFor = (excludeCols: Set<number>) => {
    let best = { index: -1, count: 0 };
    for (let c = 0; c < g.cols; c++) {
      if (excludeCols.has(c)) continue;
      let n = 0;
      for (let r = 0; r < g.rows; r++) if (isTimeLabel(text(r, c))) n++;
      if (n > best.count) best = { index: c, count: n };
    }
    return best;
  };
  const timeRowFor = (excludeRows: Set<number>) => {
    let best = { index: -1, count: 0 };
    for (let r = 0; r < g.rows; r++) {
      if (excludeRows.has(r)) continue;
      let n = 0;
      for (let c = 0; c < g.cols; c++) if (isTimeLabel(text(r, c))) n++;
      if (n > best.count) best = { index: r, count: n };
    }
    return best;
  };

  // A: günler sütunlarda (başlık satırı), saatler bir sütunda
  const optA = bestDayRow ? { day: bestDayRow, time: timeColFor(new Set(bestDayRow.hits.keys())) } : null;
  // B: günler satırlarda (başlık sütunu), saatler bir satırda
  const optB = bestDayCol ? { day: bestDayCol, time: timeRowFor(new Set(bestDayCol.hits.keys())) } : null;
  const score = (o: typeof optA) => (o ? o.day.hits.size * 2 + o.time.count : -1);
  const daysInColumns = score(optA) >= score(optB);
  const opt = daysInColumns ? optA : optB;
  if (!opt) return null;

  // Ekseni "gün ekseni" ve "zaman ekseni" olarak soyutla
  const T = daysInColumns ? g.rows : g.cols; // zaman ekseni uzunluğu
  const cellAt = (t: number, d: number) => (daysInColumns ? at[t]?.[d] : at[d]?.[t]);
  const tStart = (cell: Cell) => (daysInColumns ? cell.r : cell.c);
  const tSpan = (cell: Cell) => (daysInColumns ? cell.rowSpan : cell.colSpan);
  const headerT = opt.day.index; // gün başlıklarının bulunduğu zaman indeksi
  const timeLine = opt.time.index; // saat etiketlerinin bulunduğu gün-ekseni indeksi

  // Her zaman dilimi (satır) için başlangıç/bitiş
  const slotTimes: ({ start: string | null; end: string | null; endDerived: boolean } | null)[] = [];
  for (let t = 0; t < T; t++) {
    if (t === headerT || timeLine < 0) {
      slotTimes.push(null);
      continue;
    }
    const cell = cellAt(t, timeLine);
    const times = cell && isTimeLabel(cell.text) ? fixRange(findTimes(cell.text)) : [];
    // Bitiş başlangıçtan önce okunduysa (OCR rakam hatası) bitiş tahmin edilmez, boş bırakılır
    const end = times[1] && toMin(times[1]) > toMin(times[0]) ? times[1] : null;
    slotTimes.push(times.length ? { start: times[0], end, endDerived: false } : null);
  }
  // Bitişi yazmayan satırlar: bir sonraki satırın başlangıcı (işaretli)
  for (let t = 0; t < T; t++) {
    const s = slotTimes[t];
    if (s && !s.end) {
      const next = slotTimes.slice(t + 1).find((x) => x?.start);
      if (next?.start && toMin(next.start) > toMin(s.start!)) {
        s.end = next.start;
        s.endDerived = true;
      }
    }
  }
  const timeRows = slotTimes.filter(Boolean).length;

  const dayIdx = [...opt.day.hits.entries()].sort((a, b) => a[0] - b[0]);
  // Okunamayan gün başlığı: iki yanındaki günler sıralıysa aradaki gün kesindir (ör. Pzt, ?, Çar → Salı).
  // Yine de kullanıcıdan kontrol etmesi istenir.
  const inferredDays = new Set<number>();
  const known = [...dayIdx];
  for (let i = 0; i + 1 < known.length; i++) {
    const [c0, w0] = known[i];
    const [c1, w1] = known[i + 1];
    if (c1 - c0 > 1 && w1 - w0 === c1 - c0)
      for (let c = c0 + 1; c < c1; c++) {
        const wd = w0 + (c - c0);
        dayIdx.push([c, wd]);
        inferredDays.add(wd);
      }
  }
  dayIdx.sort((a, b) => a[0] - b[0]);

  const raw: { weekday: number; tFrom: number; tTo: number; content: CellContent; conf: number; boxed: boolean }[] = [];
  let cellsRead = 0;
  let cellsUnclear = 0;

  for (const [d, weekday] of dayIdx) {
    for (let t = 0; t < T; t++) {
      if (t === headerT) continue;
      const cell = cellAt(t, d);
      if (!cell || tStart(cell) !== t) continue; // birleşik hücrenin devamı
      if (!cell.text.trim() || dayOfText(cell.text) !== null || isTimeLabel(cell.text)) continue;
      const content = parseCellText(cell.text);
      if (!content.name) {
        if (clean(cell.text).length > 2) cellsUnclear++;
        continue;
      }
      cellsRead++;
      raw.push({ weekday, tFrom: t, tTo: t + tSpan(cell) - 1, content, conf: cell.conf, boxed: !!cell.boxed });
    }
  }

  // Aynı sütunda art arda gelen aynı ders → tek uzun ders (birleştirilmemiş tablolar için)
  raw.sort((a, b) => a.weekday - b.weekday || a.tFrom - b.tFrom);
  const merged: typeof raw = [];
  for (const item of raw) {
    const prev = merged[merged.length - 1];
    if (
      prev &&
      prev.weekday === item.weekday &&
      item.tFrom === prev.tTo + 1 &&
      fold(prev.content.name!).replace(/\s/g, "") === fold(item.content.name!).replace(/\s/g, "")
    ) {
      prev.tTo = item.tTo;
      prev.content.room ??= item.content.room;
      prev.content.instructor ??= item.content.instructor;
      prev.content.code ??= item.content.code;
      prev.conf = Math.min(prev.conf, item.conf);
    } else merged.push({ ...item, content: { ...item.content } });
  }

  const courses: ParsedCourse[] = merged.map((m) => {
    const first = slotTimes[m.tFrom];
    const last = slotTimes[m.tTo];
    const notes = [...m.content.notes];
    const start = first?.start ?? null;
    const end = last?.end ?? null;
    let endState: FieldState = end ? "ok" : "missing";
    if (end && last?.endDerived) {
      endState = "check";
      notes.push("Bitiş saati tabloda yazmıyor; bir sonraki satırın başlangıcı kullanıldı.");
    }
    if (inferredDays.has(m.weekday)) notes.push("Gün başlığı okunamadı; gün, yanındaki sütunlardan çıkarıldı. Kontrol et.");
    if (method === "tablo-hizalama" && !m.boxed && m.tFrom === m.tTo && end) {
      endState = endState === "ok" ? "check" : endState;
      notes.push("Ders birden fazla saate yayılıyor olabilir; bitiş saatini kontrol et.");
    }
    const lowConfidence = m.conf < lowConf;
    return {
      name: m.content.name!,
      code: m.content.code,
      instructor: m.content.instructor,
      nameState: lowConfidence ? "check" : "ok",
      slots: [
        {
          weekday: m.weekday,
          start,
          end,
          room: m.content.room,
          state: {
            weekday: inferredDays.has(m.weekday) ? "check" : "ok",
            start: start ? (lowConfidence ? "check" : "ok") : "missing",
            end: endState,
            room: m.content.room ? (lowConfidence ? "check" : "ok") : "missing",
          },
          notes,
        },
      ],
    };
  });

  const warnings: string[] = [];
  if (timeRows === 0) warnings.push("Tabloda saat sütunu bulunamadı; saatleri elle girmen gerekecek.");
  if (inferredDays.size) warnings.push("Bazı gün başlıkları okunamadı; sıralamadan çıkarıldı.");
  if (cellsUnclear > 0) warnings.push(`${cellsUnclear} hücre okunamadı veya ders adı çıkarılamadı.`);

  return {
    method,
    courses: groupCourses(courses),
    match: { daysFound: dayIdx.map(([, w]) => w), timeRows, cellsRead, cellsUnclear },
    warnings,
  };
}

/* =========================== Konumlu parçalardan ızgara =========================== */

const cx = (t: Token) => (t.x0 + t.x1) / 2;
const cy = (t: Token) => (t.y0 + t.y1) / 2;
const median = (a: number[]) => {
  if (!a.length) return 0;
  const s = [...a].sort((x, y) => x - y);
  return s[Math.floor(s.length / 2)];
};

/** Parçaları satırlara gruplar (aynı hizadaki kelimeler). */
export function groupLines(tokens: Token[]): Token[][] {
  const h = median(tokens.map((t) => t.y1 - t.y0)) || 10;
  const sorted = [...tokens].sort((a, b) => cy(a) - cy(b));
  const lines: Token[][] = [];
  for (const t of sorted) {
    const line = lines.find((l) => Math.abs(median(l.map(cy)) - cy(t)) < h * 0.55);
    if (line) line.push(t);
    else lines.push([t]);
  }
  lines.forEach((l) => l.sort((a, b) => a.x0 - b.x0));
  return lines.sort((a, b) => median(a.map(cy)) - median(b.map(cy)));
}

/** Kelimeleri hücre metnine çevirir (satır sonları korunur). */
export function tokensToText(tokens: Token[]) {
  return groupLines(tokens)
    .map((l) => l.map((t) => t.text).join(" "))
    .join("\n");
}

/** Bilinen hücre dikdörtgenlerine (çizgi tespitinden) kelimeleri yerleştirip ızgara kurar. */
export function gridFromRects(
  rects: { r: number; c: number; rowSpan: number; colSpan: number; x0: number; y0: number; x1: number; y1: number }[],
  rows: number,
  cols: number,
  tokens: Token[],
): Grid {
  const bucket = new Map<number, Token[]>();
  for (const t of tokens) {
    const x = cx(t);
    const y = cy(t);
    const i = rects.findIndex((r) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1);
    if (i >= 0) bucket.set(i, [...(bucket.get(i) ?? []), t]);
  }
  const cells: Cell[] = rects.map((r, i) => {
    const ts = bucket.get(i) ?? [];
    return {
      r: r.r,
      c: r.c,
      rowSpan: r.rowSpan,
      colSpan: r.colSpan,
      text: tokensToText(ts),
      conf: ts.length ? Math.min(...ts.map((t) => t.conf)) : 100,
    };
  });
  return { rows, cols, cells };
}

/**
 * Çizgisi olmayan tablolar için: gün başlıklarını ve saat etiketlerini "çapa" alıp
 * sütun/satır sınırlarını hizalamadan çıkarır.
 */
export function gridFromAnchors(tokens: Token[], boxes: { x0: number; y0: number; x1: number; y1: number }[] = []): Grid | null {
  // Gün çapaları (tek kelime gün adı)
  const dayAnchors = tokens
    .map((t) => ({ t, d: matchDay(t.text) }))
    .filter((x): x is { t: Token; d: number } => x.d !== null);
  if (dayAnchors.length < 2) return null;

  const h = median(tokens.map((t) => t.y1 - t.y0)) || 10;
  // Aynı satırda mı (günler sütunlarda) yoksa aynı sütunda mı (günler satırlarda)?
  const ys = dayAnchors.map((a) => cy(a.t));
  const xs = dayAnchors.map((a) => cx(a.t));
  const ySpread = Math.max(...ys) - Math.min(...ys);
  const xSpread = Math.max(...xs) - Math.min(...xs);
  const daysInColumns = ySpread < h * 2 && xSpread > ySpread;

  // Aynı günü iki kez sayma, sıraya diz
  const seen = new Set<number>();
  const anchors = dayAnchors
    .sort((a, b) => (daysInColumns ? cx(a.t) - cx(b.t) : cy(a.t) - cy(b.t)))
    .filter((a) => (seen.has(a.d) ? false : (seen.add(a.d), true)));
  if (anchors.length < 2) return null;

  const pos = (t: Token) => (daysInColumns ? cx(t) : cy(t)); // gün ekseni
  const other = (t: Token) => (daysInColumns ? cy(t) : cx(t)); // zaman ekseni
  const dayCenters = anchors.map((a) => pos(a.t));
  const gap = median(dayCenters.slice(1).map((v, i) => v - dayCenters[i])) || 100;
  const dayBounds = dayCenters.map((c, i) => [
    i === 0 ? c - gap / 2 : (dayCenters[i - 1] + c) / 2,
    i === dayCenters.length - 1 ? c + gap / 2 : (c + dayCenters[i + 1]) / 2,
  ]);
  const headerEdge = daysInColumns
    ? Math.max(...anchors.map((a) => a.t.y1))
    : Math.max(...anchors.map((a) => a.t.x1));

  // Zaman etiketleri: gün sütunlarının dışında (önünde) kalan ve saat içeren satırlar/parçalar
  const firstDayStart = dayBounds[0][0];
  const timeTokens = tokens.filter(
    (t) => findTimes(t.text).length > 0 && pos(t) < firstDayStart && other(t) > headerEdge - h * 0.5,
  );
  // Zaman etiketlerini zaman ekseninde kümele
  const timeGroups: Token[][] = [];
  const timeH = median(timeTokens.map((t) => t.y1 - t.y0)) || h;
  for (const t of [...timeTokens].sort((a, b) => other(a) - other(b))) {
    const g = timeGroups[timeGroups.length - 1];
    // İki satıra yazılmış etiket ("08:30" / "09:15") tek gruptur; satırlar arası boşluk daha büyüktür
    const tol = daysInColumns ? h * 1.45 : gap * 0.25;
    const d = g ? other(t) - Math.max(...g.map(other)) : Infinity;
    const gTimes = g ? g.flatMap((x) => findTimes(x.text)) : [];
    const tTimes = findTimes(t.text);
    // Tek saatlik iki etiket alt alta ve ikincisi daha geçse: başlangıç / bitiş çiftidir
    const pair =
      daysInColumns &&
      gTimes.length === 1 &&
      tTimes.length === 1 &&
      toMin(tTimes[0]) > toMin(gTimes[0]) &&
      d < timeH * 2.2;
    if (g && (d < tol || pair)) g.push(t);
    else timeGroups.push([t]);
  }
  // Tek satırda "08:30" ve alt satırda "09:15" gibi iki parçalı etiketleri birleştir
  const timeCenters = timeGroups.map((g) => median(g.map(other)));
  const timeBounds = timeCenters.map((c, i) => [
    i === 0 ? headerEdge : (timeCenters[i - 1] + c) / 2,
    i === timeCenters.length - 1 ? Infinity : (c + timeCenters[i + 1]) / 2,
  ]);
  if (timeGroups.length === 0) {
    // Saat yoksa: tek zaman bandı (saatler eksik olarak işaretlenecek)
    timeBounds.push([headerEdge, Infinity]);
  }

  const T = timeBounds.length + 1;
  const D = anchors.length + 1;
  const buckets = new Map<string, Token[]>();
  const put = (t: number, d: number, tok: Token) => {
    const k = `${t},${d}`;
    buckets.set(k, [...(buckets.get(k) ?? []), tok]);
  };
  anchors.forEach((a, i) => put(0, i + 1, a.t));
  timeGroups.forEach((g, i) => g.forEach((tok) => put(i + 1, 0, tok)));
  const used = new Set<Token>([...anchors.map((a) => a.t), ...timeGroups.flat()]);

  // Dolgulu kutular: kutunun içindeki tüm yazılar tek hücredir ve kutu kaç saat satırını
  // kaplıyorsa ders o kadar sürer
  const spans = new Map<string, number>();
  if (timeGroups.length > 0)
    for (const b of boxes) {
      const p0 = daysInColumns ? b.x0 : b.y0;
      const p1 = daysInColumns ? b.x1 : b.y1;
      const o0 = daysInColumns ? b.y0 : b.x0;
      const o1 = daysInColumns ? b.y1 : b.x1;
      if (p1 - p0 > gap * 1.3 || o0 < headerEdge - h * 0.3) continue; // birden çok güne taşan şeyler kutu değildir
      const d = dayBounds.findIndex(([a, bb]) => (p0 + p1) / 2 >= a && (p0 + p1) / 2 < bb);
      const covered = timeCenters.map((c, i) => (c >= o0 && c <= o1 ? i : -1)).filter((i) => i >= 0);
      if (d < 0 || covered.length === 0) continue;
      const inside = tokens.filter(
        (t) => !used.has(t) && cx(t) >= b.x0 && cx(t) <= b.x1 && cy(t) >= b.y0 && cy(t) <= b.y1,
      );
      if (!inside.length) continue;
      const t0 = covered[0];
      inside.forEach((tok) => {
        put(t0 + 1, d + 1, tok);
        used.add(tok);
      });
      spans.set(`${t0 + 1},${d + 1}`, covered.length);
    }

  for (const tok of tokens) {
    if (used.has(tok)) continue;
    const p = pos(tok);
    const o = other(tok);
    if (o < headerEdge - h * 0.3) continue; // başlığın üstündeki yazılar (sayfa başlığı vb.)
    const d = dayBounds.findIndex(([a, b]) => p >= a && p < b);
    const t = timeBounds.findIndex(([a, b]) => o >= a && o < b);
    if (d >= 0 && t >= 0) put(t + 1, d + 1, tok);
  }

  const cells: Cell[] = [];
  const coveredBySpan = new Set<string>();
  for (const [k, n] of spans) {
    const [t, d] = k.split(",").map(Number);
    for (let i = 1; i < n; i++) coveredBySpan.add(`${t + i},${d}`);
  }
  for (let t = 0; t < T; t++)
    for (let d = 0; d < D; d++) {
      const k = `${t},${d}`;
      if (coveredBySpan.has(k)) continue;
      const toks = buckets.get(k) ?? [];
      const span = spans.get(k);
      const cell: Cell = {
        r: daysInColumns ? t : d,
        c: daysInColumns ? d : t,
        rowSpan: daysInColumns ? (span ?? 1) : 1,
        colSpan: daysInColumns ? 1 : (span ?? 1),
        text: tokensToText(toks),
        conf: toks.length ? Math.min(...toks.map((x) => x.conf)) : 100,
        boxed: span !== undefined,
      };
      cells.push(cell);
    }
  return { rows: daysInColumns ? T : D, cols: daysInColumns ? D : T, cells };
}

/* =========================== Liste düzeni =========================== */

/**
 * Satır satır yazılmış programlar:
 *   "Pazartesi 09:00-10:50 Veri Tabanı Yönetimi B-204 Dr. Öğr. Üyesi Ayşe Yılmaz"
 *   veya gün başlığı + altında "09:00 - 10:50 Veri Tabanı ..." satırları.
 */
export function parseLines(lines: { text: string; conf: number }[]): ParseResult {
  let currentDay: number | null = null;
  const courses: ParsedCourse[] = [];
  let pending: { course: ParsedCourse; textLines: string[]; conf: number } | null = null;
  let unclear = 0;
  const days = new Set<number>();

  const flush = () => {
    if (!pending) return;
    const content = parseCellText(pending.textLines.join("\n"));
    if (content.name) {
      const low = pending.conf < 60;
      pending.course.name = content.name;
      pending.course.code = content.code;
      pending.course.instructor = content.instructor;
      pending.course.nameState = low ? "check" : "ok";
      const slot = pending.course.slots[0];
      slot.room = content.room;
      slot.state.room = content.room ? (low ? "check" : "ok") : "missing";
      slot.notes.push(...content.notes);
      courses.push(pending.course);
    } else unclear++;
    pending = null;
  };

  for (const { text, conf } of lines) {
    const line = clean(text);
    if (!line) continue;
    const words = line.split(" ");
    const lead = matchDay(words[0]);
    const times = findTimes(line);
    let rest = line;
    if (lead !== null) {
      currentDay = lead;
      days.add(lead);
      rest = words.slice(1).join(" ");
    }
    if (times.length > 0) {
      flush();
      rest = clean(fixDigits(rest).replace(TIME_RE, " ").replace(/\s[-–—]\s|^[-–—\s]+|[-–—\s]+$/g, " "));
      const fixed = fixRange(times);
      const start = fixed[0];
      const end = fixed[1] ?? null;
      pending = {
        conf,
        textLines: rest ? [rest] : [],
        course: {
          name: "",
          code: null,
          instructor: null,
          nameState: "ok",
          slots: [
            {
              weekday: currentDay,
              start,
              end,
              room: null,
              state: {
                weekday: currentDay ? "ok" : "missing",
                start: conf < 60 ? "check" : "ok",
                end: end ? (conf < 60 ? "check" : "ok") : "missing",
                room: "missing",
              },
              notes: [],
            },
          ],
        },
      };
    } else if (lead !== null && words.length <= 3) {
      flush(); // sadece gün başlığı
    } else if (pending && pending.textLines.length < 3) {
      pending.textLines.push(rest);
      pending.conf = Math.min(pending.conf, conf);
    }
  }
  flush();

  return {
    method: "liste",
    courses: groupCourses(courses),
    match: { daysFound: [...days], timeRows: courses.length, cellsRead: courses.length, cellsUnclear: unclear },
    warnings: unclear ? [`${unclear} satırda ders adı çıkarılamadı.`] : [],
  };
}

/* =========================== Excel liste düzeni (başlıklı sütunlar) =========================== */

const HEADER_MAP: [keyof ColumnRoles, RegExp][] = [
  ["day", /^(gün|gun|day)$/i],
  ["time", /^(saat|ders saati|zaman|time)$/i],
  ["start", /^(başlangıç|baslangic|başlama|start)/i],
  ["end", /^(bitiş|bitis|end)/i],
  ["name", /^(ders|ders ad[ıi]|dersin ad[ıi]|course|ad)$/i],
  ["code", /^(kod|ders kodu|code)$/i],
  ["room", /^(derslik|sınıf|sinif|yer|salon|room)$/i],
  ["instructor", /^(öğretim eleman[ıi]|ogretim eleman[ıi]|hoca|eğitmen|egitmen|öğretim üyesi|instructor)$/i],
];
type ColumnRoles = { day?: number; time?: number; start?: number; end?: number; name?: number; code?: number; room?: number; instructor?: number };

/** Başlık satırında "Gün / Saat / Ders / Derslik" gibi sütun adları varsa doğrudan eşleştirir. */
export function parseTableWithHeaders(rows: string[][]): ParseResult | null {
  for (let h = 0; h < Math.min(rows.length, 10); h++) {
    const roles: ColumnRoles = {};
    rows[h].forEach((v, i) => {
      const t = clean(v);
      for (const [role, re] of HEADER_MAP) if (re.test(t) && roles[role] === undefined) roles[role] = i;
    });
    if (roles.day === undefined || roles.name === undefined || (roles.time === undefined && roles.start === undefined)) continue;
    const courses: ParsedCourse[] = [];
    let lastDay: number | null = null;
    for (const row of rows.slice(h + 1)) {
      const name = clean(row[roles.name] ?? "");
      if (!name) continue;
      const dayText = clean(row[roles.day] ?? "");
      const weekday: number | null = dayText ? dayOfText(dayText) : lastDay;
      if (weekday) lastDay = weekday;
      const times =
        roles.time !== undefined
          ? findTimes(row[roles.time] ?? "")
          : [findTimes(row[roles.start!] ?? "")[0], roles.end !== undefined ? findTimes(row[roles.end] ?? "")[0] : undefined].filter(Boolean) as string[];
      const room = roles.room !== undefined ? clean(row[roles.room] ?? "") || null : null;
      courses.push({
        name,
        code: roles.code !== undefined ? clean(row[roles.code] ?? "") || null : null,
        instructor: roles.instructor !== undefined ? clean(row[roles.instructor] ?? "") || null : null,
        nameState: "ok",
        slots: [
          {
            weekday,
            start: times[0] ?? null,
            end: times[1] ?? null,
            room,
            state: {
              weekday: weekday ? (dayText ? "ok" : "check") : "missing",
              start: times[0] ? "ok" : "missing",
              end: times[1] ? "ok" : "missing",
              room: room ? "ok" : "missing",
            },
            notes: weekday && !dayText ? ["Gün hücresi boş; üstteki satırın günü kullanıldı."] : [],
          },
        ],
      });
    }
    return {
      method: "excel-liste",
      courses: groupCourses(courses),
      match: { daysFound: [...new Set(courses.map((c) => c.slots[0].weekday).filter((d): d is number => !!d))], timeRows: courses.length, cellsRead: courses.length, cellsUnclear: 0 },
      warnings: [],
    };
  }
  return null;
}

/* =========================== Birleştirme, tekrar ve çakışma =========================== */

export const courseKey = (name: string) => fold(name).replace(/[^a-z0-9]/g, "");

/** Aynı dersin farklı gün/saatlerini tek derste toplar, aynı saati iki kez eklemez. */
export function groupCourses(list: ParsedCourse[]): ParsedCourse[] {
  const map = new Map<string, ParsedCourse>();
  for (const c of list) {
    const key = courseKey(c.name);
    const existing = map.get(key);
    if (!existing) {
      map.set(key, { ...c, slots: [...c.slots] });
      continue;
    }
    existing.code ??= c.code;
    existing.instructor ??= c.instructor;
    if (c.nameState === "check") existing.nameState = "check";
    for (const s of c.slots) {
      const dup = existing.slots.some((x) => x.weekday === s.weekday && x.start === s.start && x.end === s.end);
      if (!dup) existing.slots.push(s);
    }
  }
  const out = [...map.values()];
  out.forEach((c) => c.slots.sort((a, b) => (a.weekday ?? 9) - (b.weekday ?? 9) || (a.start ?? "").localeCompare(b.start ?? "")));
  return out;
}

export type SimpleSlot = { weekday: number; start: string; end: string; label: string };

/** Aynı gün kesişen saat aralıklarını bulur. */
export function findConflicts(slots: SimpleSlot[]) {
  const out: [SimpleSlot, SimpleSlot][] = [];
  for (let i = 0; i < slots.length; i++)
    for (let j = i + 1; j < slots.length; j++) {
      const a = slots[i];
      const b = slots[j];
      if (a.weekday === b.weekday && toMin(a.start) < toMin(b.end) && toMin(b.start) < toMin(a.end)) out.push([a, b]);
    }
  return out;
}

/** Sonuçların "geçerli ders saati" sayısı: çözümleme yöntemlerini kıyaslamak için. */
export function resultScore(r: ParseResult | null) {
  if (!r) return -1;
  return r.courses.reduce(
    (n, c) => n + c.slots.filter((s) => s.weekday && s.start && s.end).length * 2 + c.slots.length,
    0,
  );
}

/* ====================== Bölüm programı (sınıf sütunlu tablo) ====================== */

/** "1.SINIF", "3. Sınıf", "III. SINIF", "Hazırlık" → sınıf numarası (hazırlık = 0) */
export function gradeOfText(text: string): number | null {
  const t = fold(clean(text));
  if (/^hazirlik(\s*sinifi?)?$/.test(t)) return 0;
  const m = t.match(/^([1-6]|i{1,3}|iv|v|vi)\s*\.?\s*sinif(i|lar)?\b/);
  if (!m) return null;
  const roman: Record<string, number> = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6 };
  return /\d/.test(m[1]) ? Number(m[1]) : roman[m[1]];
}

/** Profildeki "3. sınıf" / "Hazırlık" değerinden sınıf numarası */
export function gradeOfProfile(v: string | null | undefined): number | null {
  if (!v) return null;
  if (/hazırlık/i.test(v)) return 0;
  const m = v.match(/^(\d)\./);
  return m ? Number(m[1]) : null;
}

export function gradeLabel(n: number) {
  return n === 0 ? "Hazırlık" : `${n}. sınıf`;
}

/** Başlık satırında en az iki sınıf sütunu varsa: satır no ve sütun → sınıf */
export function findGradeHeader(g: Grid): { row: number; cols: Map<number, number> } | null {
  let best: { row: number; cols: Map<number, number> } | null = null;
  for (let r = 0; r < Math.min(g.rows, 8); r++) {
    const cols = new Map<number, number>();
    for (const cell of g.cells) {
      if (cell.r !== r) continue;
      const gr = gradeOfText(cell.text);
      if (gr !== null && ![...cols.values()].includes(gr)) cols.set(cell.c, gr);
    }
    if (cols.size >= 2 && (!best || cols.size > best.cols.size)) best = { row: r, cols };
  }
  return best;
}

/** TÜMÜ BÜYÜK HARF ders adlarını okunur hale getirir: "VERİ TABANI I" → "Veri Tabanı I" */
export function tidyCase(name: string) {
  const letters = name.match(/\p{L}/gu) ?? [];
  const upper = letters.filter((c) => c === c.toLocaleUpperCase("tr") && c !== c.toLocaleLowerCase("tr")).length;
  if (letters.length < 4 || upper / letters.length < 0.85) return name;
  const small = new Set(["ve", "ile", "of", "and", "to", "in", "for", "the", "de", "da"]);
  // Türkçe harf (Ç Ğ İ Ö Ş Ü) yoksa ad büyük olasılıkla İngilizcedir: "DIGITAL" → "Digital" (Dıgıtal değil)
  // ("VE", "İLE" gibi Türkçe bağlaçlar varsa Türkçedir: "TABANLI" → "Tabanlı")
  const locale = /[ÇĞİÖŞÜ]/.test(name) || /(^|\s)(VE|ILE)(\s|$)/.test(name) ? "tr" : "en";
  return name
    .split(" ")
    .map((w, i) => {
      if (/^(I{1,3}|IV|V|VI{0,3}|\d.*|[A-Z]{1,2}\d.*)$/.test(w)) return w; // Romen rakamı, sayı, 4.0 gibi
      const low = w.toLocaleLowerCase(locale);
      if (i > 0 && small.has(low)) return low;
      return low.charAt(0).toLocaleUpperCase(locale) + low.slice(1);
    })
    .join(" ");
}

/**
 * Bölüm haftalık programı: satırlar saat (günler sol sütunda alt alta), sütunlar sınıflar
 * (1.SINIF, 2.SINIF...). Yalnızca seçilen sınıfın sütunu okunur.
 * grade null ise sınıf listesi döner, ders çıkarılmaz (kullanıcıya sorulur).
 */
export function analyzeGradeGrid(g: Grid, grade: number | null): ParseResult | null {
  const header = findGradeHeader(g);
  if (!header) return null;
  const at = gridIndex(g);
  const text = (r: number, c: number) => at[r]?.[c]?.text ?? "";
  const gradeCols = [...header.cols.entries()].sort((a, b) => a[0] - b[0]);
  const grades = gradeCols.map(([, n]) => ({ grade: n, label: gradeLabel(n) }));
  const firstGradeCol = gradeCols[0][0];

  // Saat sütunu: sınıf sütunlarının solunda en çok saat etiketi olan sütun
  let timeCol = -1;
  let best = 0;
  for (let c = 0; c < firstGradeCol; c++) {
    let n = 0;
    for (let r = header.row + 1; r < g.rows; r++) if (isTimeLabel(text(r, c))) n++;
    if (n > best) [best, timeCol] = [n, c];
  }
  // Gün sütunu: gün adlarını içeren (genelde birleşik, dikey yazılı) sütun
  let dayCol = -1;
  best = 0;
  for (let c = 0; c < firstGradeCol; c++) {
    if (c === timeCol) continue;
    const seen = new Set<number>();
    for (const cell of g.cells) if (cell.c === c && cell.r > header.row && dayOfText(cell.text) !== null) seen.add(dayOfText(cell.text)!);
    if (seen.size > best) [best, dayCol] = [seen.size, c];
  }

  // Her satırın günü ve saati
  const rowDay: (number | null)[] = Array(g.rows).fill(null);
  const rowTime: ({ start: string; end: string | null } | null)[] = Array(g.rows).fill(null);
  let inferred = false;
  let day = 0;
  let prevStart = -1;
  const rowTimes = (r: number) => (timeCol >= 0 && isTimeLabel(text(r, timeCol)) ? fixRange(findTimes(text(r, timeCol))) : []);
  // Günün ilk saati (ör. 08:00): gün sütunu okunamazsa yeni gün, saat buraya döndüğünde başlar.
  // Yalnızca "saat geriye gitti" demek yetmez: tek bir yanlış okunan saat (11:00 → 22:00) günü kaydırırdı.
  let firstStart = Infinity;
  for (let r = header.row + 1; r < g.rows; r++) {
    const t = rowTimes(r);
    if (t.length) firstStart = Math.min(firstStart, toMin(t[0]));
  }
  for (let r = header.row + 1; r < g.rows; r++) {
    const times = rowTimes(r);
    if (times.length) {
      const end = times[1] && toMin(times[1]) > toMin(times[0]) ? times[1] : null;
      rowTime[r] = { start: times[0], end };
    }
    if (dayCol >= 0 && best >= 2) rowDay[r] = dayOfText(text(r, dayCol));
    else if (times.length) {
      // Gün sütunu okunamadı: saat başa döndüğünde (20:00 → 08:00) yeni gün başlar
      const st = toMin(times[0]);
      if (day === 0 || (st < prevStart && st <= firstStart + 60)) day++;
      prevStart = st;
      rowDay[r] = day <= 7 ? day : null;
      inferred = true;
    }
  }

  const empty: ParseResult = {
    method: "sinif-sutunlu",
    courses: [],
    match: {
      daysFound: [...new Set(rowDay.filter((d): d is number => d !== null))].sort(),
      timeRows: rowTime.filter(Boolean).length,
      cellsRead: 0,
      cellsUnclear: 0,
    },
    warnings: [],
    grades,
    grade,
  };
  if (grade === null) return empty;
  const target = gradeCols.find(([, n]) => n === grade)?.[0];
  if (target === undefined) {
    empty.warnings.push(`Bu dosyada ${gradeLabel(grade)} sütunu bulunamadı; listeden sınıfını seç.`);
    return empty;
  }

  // Seçilen sütunda satır satır dersler; aynı ders art arda saatlerde tekrar ediyorsa tek derstir
  type Raw = { weekday: number; rFrom: number; rTo: number; content: CellContent; conf: number };
  const raw: Raw[] = [];
  let cellsRead = 0;
  let cellsUnclear = 0;
  for (let r = header.row + 1; r < g.rows; r++) {
    const cell = at[r]?.[target];
    if (!cell || cell.r !== r || !cell.text.trim()) continue;
    const weekday = rowDay[r];
    if (weekday === null || isTimeLabel(cell.text) || dayOfText(cell.text) !== null) continue;
    const content = parseCellText(dedupeLines(cell.text));
    if (!content.name) {
      if (clean(cell.text).length > 2) cellsUnclear++;
      continue;
    }
    content.name = tidyCase(content.name);
    cellsRead++;
    const rTo = r + cell.rowSpan - 1;
    const prev = raw[raw.length - 1];
    if (
      prev &&
      prev.weekday === weekday &&
      prev.rTo === r - 1 &&
      fold(prev.content.name!).replace(/\s/g, "") === fold(content.name).replace(/\s/g, "")
    ) {
      prev.rTo = rTo;
      prev.content.room ??= content.room;
      prev.content.instructor ??= content.instructor;
      prev.conf = Math.min(prev.conf, cell.conf);
    } else raw.push({ weekday, rFrom: r, rTo, content, conf: cell.conf });
  }

  const courses: ParsedCourse[] = raw.map((m) => {
    const first = rowTime[m.rFrom];
    const last = rowTime[m.rTo];
    const notes = [...m.content.notes];
    if (inferred) notes.push("Gün sütunu okunamadı; gün, saatlerin sırasından çıkarıldı. Kontrol et.");
    const low = m.conf < 60;
    const room = m.content.room ? m.content.room.replace(/\s*-\s*/, "-") : null;
    return {
      name: m.content.name!,
      code: m.content.code,
      instructor: m.content.instructor,
      nameState: low ? "check" : "ok",
      slots: [
        {
          weekday: m.weekday,
          start: first?.start ?? null,
          end: last?.end ?? null,
          room,
          state: {
            weekday: inferred ? "check" : "ok",
            start: first?.start ? (low ? "check" : "ok") : "missing",
            end: last?.end ? "ok" : "missing",
            room: room ? (low ? "check" : "ok") : "missing",
          },
          notes,
        },
      ],
    };
  });

  const warnings: string[] = [];
  if (!courses.length) warnings.push(`${gradeLabel(grade)} sütununda ders bulunamadı.`);
  if (cellsUnclear) warnings.push(`${cellsUnclear} hücre okunamadı veya ders adı çıkarılamadı.`);
  return {
    method: "sinif-sutunlu",
    courses: groupCourses(courses),
    match: { ...empty.match, cellsRead, cellsUnclear },
    warnings,
    grades,
    grade,
  };
}

/** Birleşik hücrede aynı ders her saat için tekrar yazılmışsa tek kopyası kalır; başka satırın içinde geçen satır atılır. */
export function dedupeLines(text: string) {
  const lines = text.split(/\n+/).map(clean).filter(Boolean);
  const key = (l: string) => fold(l).replace(/[^a-z0-9]/g, "");
  const out: string[] = [];
  for (const l of lines) {
    const k = key(l);
    if (!k || out.some((o) => key(o).includes(k))) continue;
    // Daha önce eklenen kısa satır bu satırın içindeyse onu bununla değiştir
    const i = out.findIndex((o) => k.includes(key(o)));
    if (i >= 0) out[i] = l;
    else out.push(l);
  }
  return out.join("\n");
}
