/**
 * Dosya okuyucular: OCR (Tesseract.js), PDF (PDF.js), Excel (SheetJS).
 * Hepsi tarayıcıda çalışır, dosyalar sunucuya yüklenmez.
 * OCR motoru ve Türkçe dil verisi kendi sitemizden (/ocr) yüklenir; dış servis yoktur.
 */
import type { Cell, Grid, Token } from "./core";

export type Progress = (stage: string, ratio: number | null) => void;

/* ----------------------------------- OCR ----------------------------------- */

type TessWorker = Awaited<ReturnType<typeof import("tesseract.js")["createWorker"]>>;
let workerPromise: Promise<TessWorker> | null = null;
let currentProgress: Progress | null = null;

async function getWorker(onProgress: Progress) {
  currentProgress = onProgress;
  if (!workerPromise) {
    workerPromise = (async () => {
      const { createWorker, OEM, PSM } = await import("tesseract.js");
      const worker = await createWorker("tur", OEM.LSTM_ONLY, {
        workerPath: "/ocr/worker.min.js",
        corePath: "/ocr",
        langPath: "/ocr",
        gzip: true,
        workerBlobURL: false,
        logger: (m) => {
          const label =
            m.status === "recognizing text"
              ? "Metin okunuyor (OCR)"
              : m.status.includes("loading") || m.status.includes("initializ")
                ? "OCR motoru ve Türkçe dil verisi hazırlanıyor"
                : null;
          if (label) currentProgress?.(label, typeof m.progress === "number" ? m.progress : null);
        },
      });
      await worker.setParameters({
        // Tek blok: satırları tek tek takip eder; seyrek modun atladığı kısa satırları (derslik) kaçırmaz.
        // Kelime konumları yine ayrı ayrı gelir, tablo yapısı konumlardan çıkarılır.
        tessedit_pageseg_mode: PSM.SINGLE_BLOCK,
        preserve_interword_spaces: "1",
        user_defined_dpi: "300",
      });
      return worker;
    })().catch((e) => {
      workerPromise = null;
      throw e;
    });
  }
  return workerPromise;
}

function wordsOf(data: { blocks?: { paragraphs: { lines: { words: { text: string; confidence: number; bbox: Rect }[] }[] }[] }[] | null }) {
  const tokens: Token[] = [];
  for (const block of data.blocks ?? [])
    for (const p of block.paragraphs)
      for (const line of p.lines)
        for (const w of line.words) {
          const text = w.text.trim();
          if (!text) continue;
          tokens.push({ text, x0: w.bbox.x0, y0: w.bbox.y0, x1: w.bbox.x1, y1: w.bbox.y1, conf: w.confidence });
        }
  return tokens;
}

const overlap = (a: Token, b: Token) => {
  const ix = Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0));
  const iy = Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
  const inter = ix * iy;
  const area = Math.min((a.x1 - a.x0) * (a.y1 - a.y0), (b.x1 - b.x0) * (b.y1 - b.y0));
  return area > 0 ? inter / area : 0;
};

/**
 * Görüntüdeki kelimeleri konum ve güven puanıyla döndürür.
 * İki sayfa düzeni modu birlikte kullanılır: "tek blok" kısa satırları kaçırmaz, "seyrek metin"
 * dağınık tablo hücrelerini iyi bulur. Aynı yere düşen kelimelerden güveni yüksek olan kalır.
 */
export async function ocrTokens(canvas: HTMLCanvasElement, onProgress: Progress): Promise<Token[]> {
  const worker = await getWorker(onProgress);
  const { PSM } = await import("tesseract.js");
  const block = wordsOf((await worker.recognize(canvas, {}, { blocks: true })).data as never);
  onProgress("Metin ikinci kez taranıyor", null);
  await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
  let sparse: Token[] = [];
  try {
    sparse = wordsOf((await worker.recognize(canvas, {}, { blocks: true })).data as never);
  } finally {
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK });
  }
  let merged = [...block];
  for (const t of sparse) {
    const hits = merged.filter((m) => overlap(m, t) > 0.4);
    if (!hits.length) merged.push(t);
    else if (hits.length > 1) {
      // Tek blok modu bu kelimeyi parçalamış (ör. "08:" ":30-09:" ":15"): bütün hali kullanılır
      merged = merged.filter((m) => !hits.includes(m));
      merged.push(t);
    } else if (t.conf > hits[0].conf + 5) merged[merged.indexOf(hits[0])] = t;
  }
  return merged;
}

type Rect = { x0: number; y0: number; x1: number; y1: number };

/**
 * Kenarlıklı tablolarda her hücreyi ayrı ayrı okur. Tüm sayfayı tek seferde okumak, sütunlar
 * arasında satır yükseklikleri farklı olduğunda bazı satırları (ör. kalın ders kodu, derslik)
 * atlayabiliyor; hücre hücre okuma bu kayıpları önler. Boş hücreler atlanır.
 */
export async function ocrCells(canvas: HTMLCanvasElement, rects: Rect[], onProgress: Progress): Promise<Token[]> {
  const worker = await getWorker(onProgress);
  const { PSM } = await import("tesseract.js");
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const inked = rects.filter((r) => {
    const x0 = Math.round(r.x0 + 4);
    const y0 = Math.round(r.y0 + 4);
    const cw = Math.round(r.x1 - r.x0 - 8);
    const ch = Math.round(r.y1 - r.y0 - 8);
    if (cw < 8 || ch < 8) return false;
    const d = ctx.getImageData(x0, y0, cw, ch).data;
    let ink = 0;
    for (let i = 0; i < d.length; i += 16) if (d[i] < 120) ink++;
    return ink > 6;
  });
  await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK });
  const tokens: Token[] = [];
  const PAD = 12;
  try {
    for (let i = 0; i < inked.length; i++) {
      currentProgress = null; // hücre başına ilerleme yerine toplam ilerleme gösterilir
      onProgress(`Hücreler okunuyor (${i + 1}/${inked.length})`, i / inked.length);
      const r = inked[i];
      const x0 = Math.round(r.x0 + 3);
      const y0 = Math.round(r.y0 + 3);
      const cw = Math.round(r.x1 - r.x0 - 6);
      const ch = Math.round(r.y1 - r.y0 - 6);
      let c = document.createElement("canvas");
      c.width = cw + PAD * 2;
      c.height = ch + PAD * 2;
      const cx = c.getContext("2d")!;
      cx.fillStyle = "#fff";
      cx.fillRect(0, 0, c.width, c.height);
      cx.drawImage(canvas, x0, y0, cw, ch, PAD, PAD, cw, ch);
      // Yazı çok küçükse (sayfanın tamamı tek ekranda: ~8 px harfler) hücre büyütülür; OCR ~25-30 px harfte iyi okur
      const base = (() => {
        const id = cx.getImageData(0, 0, c.width, c.height).data;
        const heights: number[] = [];
        let run = 0;
        for (let y = 0; y < c.height; y++) {
          let ink = 0;
          for (let x = 0; x < c.width; x++) if (id[(y * c.width + x) * 4] < 110) ink++;
          if (ink >= 2) run++;
          else if (run) {
            heights.push(run);
            run = 0;
          }
        }
        if (!heights.length) return 1;
        const med = heights.sort((a, b) => a - b)[Math.floor(heights.length / 2)];
        return med < 16 ? Math.min(4, 28 / Math.max(med, 4)) : 1;
      })();
      if (base > 1.2) {
        const up = document.createElement("canvas");
        up.width = Math.round(c.width * base);
        up.height = Math.round(c.height * base);
        const ux = up.getContext("2d")!;
        ux.imageSmoothingQuality = "high";
        ux.drawImage(c, 0, 0, up.width, up.height);
        c = up;
      }
      let { data } = await worker.recognize(c, {}, { blocks: true });
      let scale = 1;
      const words = (d: typeof data) => wordsOf(d as never);
      const quality = (ws: Token[]) => ws.reduce((a, t) => a + t.conf * t.text.length, 0);
      const first = words(data);
      // Hücredeki yazı satırı sayısı (yatay mürekkep bantları) ile okunan satır sayısını karşılaştır:
      // eksik satır varsa ("09:25 / 10:10" yerine yalnızca "10:10") yeniden dene
      const inkBands = (() => {
        const id = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
        let bands = 0;
        let inBand = false;
        for (let y = 0; y < c.height; y++) {
          let ink = 0;
          for (let x = 0; x < c.width; x++) if (id[(y * c.width + x) * 4] < 110) ink++;
          const on = ink >= 2;
          if (on && !inBand) bands++;
          inBand = on;
        }
        return bands;
      })();
      const readLines = (ws: Token[]) => {
        const ys = ws.map((t) => (t.y0 + t.y1) / 2).sort((a, b) => a - b);
        const hgt = ws.length ? Math.min(...ws.map((t) => t.y1 - t.y0)) : 0;
        return ys.filter((y, i) => i === 0 || y - ys[i - 1] > hgt * 0.6).length;
      };
      // "09:00 / 08:50" gibi tutarsız saat okuması da yeniden denenir
      const inverted = (ws: Token[]) => {
        const ts = [...ws.map((t) => t.text).join(" ").matchAll(/([01]?\d|2[0-3])[:.](\d{2})/g)].map((m) => +m[1] * 60 + +m[2]);
        return ts.length >= 2 && ts[1] <= ts[0];
      };
      if (
        first.length &&
        (first.some((t) => t.conf < 55) || (inkBands <= 6 && readLines(first) < inkBands) || inverted(first))
      ) {
        // Belirsiz okuma: hücreyi büyütüp yeniden dene, daha güvenli olanı al
        const big = document.createElement("canvas");
        big.width = c.width * 2;
        big.height = c.height * 2;
        const bx = big.getContext("2d")!;
        bx.imageSmoothingQuality = "high";
        bx.drawImage(c, 0, 0, big.width, big.height);
        const again = (await worker.recognize(big, {}, { blocks: true })).data;
        const ws = words(again);
        if (
          (inverted(first) && !inverted(ws) && ws.length) ||
          (!inverted(ws) && (quality(ws) > quality(first) * 1.05 || readLines(ws) > readLines(first)))
        ) {
          data = again;
          scale = 2;
        }
      }
      if (!data.text.trim()) {
        // Kısa hücreler ("Salı", "13:00 / 13:45") blok modunda bazen boş döner: büyütüp başka modlarla dene
        const big = document.createElement("canvas");
        big.width = c.width * 2;
        big.height = c.height * 2;
        const bx = big.getContext("2d")!;
        bx.imageSmoothingQuality = "high";
        bx.drawImage(c, 0, 0, big.width, big.height);
        let best = { q: 0, data, scale: 1 };
        const tries: [HTMLCanvasElement, number, (typeof PSM)[keyof typeof PSM]][] = [
          [big, 2, PSM.SINGLE_BLOCK],
          [c, 1, PSM.SPARSE_TEXT],
          [big, 2, PSM.SINGLE_LINE],
        ];
        for (const [img, sc, mode] of tries) {
          if (mode !== PSM.SINGLE_BLOCK) await worker.setParameters({ tessedit_pageseg_mode: mode });
          const d = (await worker.recognize(img, {}, { blocks: true })).data;
          const ws = words(d);
          const q = quality(ws) * (readLines(ws) >= Math.min(inkBands, 3) ? 2 : 1);
          if (q > best.q) best = { q, data: d, scale: sc };
          if (readLines(ws) >= inkBands && ws.every((t) => t.conf >= 60)) break;
        }
        await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK });
        data = best.data;
        scale = best.scale;
      }
      for (const block of data.blocks ?? [])
        for (const p of block.paragraphs)
          for (const line of p.lines)
            for (const w of line.words) {
              const text = w.text.trim();
              if (!text) continue;
              const dx = x0 - PAD;
              const dy = y0 - PAD;
              tokens.push({
                text,
                x0: w.bbox.x0 / (scale * base) + dx,
                y0: w.bbox.y0 / (scale * base) + dy,
                x1: w.bbox.x1 / (scale * base) + dx,
                y1: w.bbox.y1 / (scale * base) + dy,
                conf: w.confidence,
              });
            }
    }
  } finally {
    currentProgress = onProgress;
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK });
  }
  onProgress("Hücreler okundu", 1);
  return tokens;
}

export async function disposeOcr() {
  if (workerPromise) {
    const w = await workerPromise.catch(() => null);
    workerPromise = null;
    await w?.terminate();
  }
}

/* ----------------------------------- PDF ----------------------------------- */

export type PdfPage = { canvas: HTMLCanvasElement; tokens: Token[] | null };

/**
 * Safari (iOS 26 öncesi) ReadableStream'i "for await" ile dolaşamıyor; PDF.js metin katmanını böyle okuyor
 * ve "undefined is not a function (near '...a of b...')" hatası veriyor. Eksikse ekliyoruz.
 */
function polyfillStreamIteration() {
  const proto = (globalThis.ReadableStream?.prototype ?? null) as
    | (ReadableStream & { [Symbol.asyncIterator]?: unknown; values?: unknown })
    | null;
  if (!proto || typeof proto[Symbol.asyncIterator] === "function") return;
  async function* values(this: ReadableStream<unknown>) {
    const reader = this.getReader();
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) return;
        yield value;
      }
    } finally {
      reader.releaseLock();
    }
  }
  Object.defineProperty(proto, "values", { value: values, configurable: true, writable: true });
  Object.defineProperty(proto, Symbol.asyncIterator, { value: values, configurable: true, writable: true });
}

/**
 * PDF sayfalarını görüntüye çevirir; metin katmanı varsa kelimeleri konumlarıyla birlikte verir.
 * Metin katmanı yoksa (taranmış PDF) tokens = null döner ve OCR uygulanır.
 */
export async function readPdf(file: File, onProgress: Progress, maxPages = 4): Promise<PdfPage[]> {
  polyfillStreamIteration();
  // "legacy" derlemesi eski iPhone/Android tarayıcıları için eksik özellikleri tamamlar
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = "/ocr/pdf.worker.min.mjs";
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const pages: PdfPage[] = [];
  const count = Math.min(doc.numPages, maxPages);
  for (let i = 1; i <= count; i++) {
    onProgress(`PDF sayfası ${i}/${count} okunuyor`, (i - 1) / count);
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const items = content.items.filter((it) => "str" in it && it.str.trim()) as {
      str: string;
      transform: number[];
      width: number;
      height: number;
    }[];
    const hasText = items.reduce((n, it) => n + it.str.trim().length, 0) > 30;
    const scale = hasText ? 2 : 2.6;
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvas, canvasContext: ctx, viewport }).promise;

    let tokens: Token[] | null = null;
    if (hasText) {
      tokens = [];
      for (const it of items) {
        const [a, b, c, d, e, f] = it.transform;
        if (Math.abs(b) > Math.abs(a) * 0.5) {
          // Dikey (döndürülmüş) yazı, ör. birleşik hücredeki "PAZARTESİ": tek parça, kutusu dört köşeden
          const n = Math.hypot(a, b) || 1;
          const up = Math.hypot(c, d) || 1;
          const corners = [
            [e, f],
            [e + (a / n) * it.width, f + (b / n) * it.width],
            [e + c * (it.height / up), f + d * (it.height / up)],
            [e + (a / n) * it.width + c * (it.height / up), f + (b / n) * it.width + d * (it.height / up)],
          ].map(([px, py]) => viewport.convertToViewportPoint(px, py));
          const xs = corners.map((p) => p[0]);
          const ys = corners.map((p) => p[1]);
          tokens.push({ text: it.str.trim(), x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys), conf: 99 });
          continue;
        }
        const [x, y] = viewport.convertToViewportPoint(e, f);
        const fontH = Math.hypot(c, d) * scale;
        const totalW = it.width * scale;
        // Parçayı kelimelere böl; kelime genişliğini karakter sayısına göre paylaştır
        const words = it.str.split(/(\s+)/);
        const chars = it.str.length || 1;
        let cursor = x;
        for (const wpart of words) {
          const wWidth = (wpart.length / chars) * totalW;
          if (wpart.trim()) tokens.push({ text: wpart.trim(), x0: cursor, y0: y - fontH, x1: cursor + wWidth, y1: y, conf: 99 });
          cursor += wWidth;
        }
      }
    }
    pages.push({ canvas, tokens });
  }
  return pages;
}

/* ---------------------------------- Excel ---------------------------------- */

export type SheetData = { name: string; rows: string[][]; grid: Grid };

function fractionToTime(v: number) {
  const total = Math.round(v * 24 * 60);
  return `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

/** Excel / CSV: hücreler ve birleştirilmiş hücreler doğrudan okunur (OCR gerekmez). */
export async function readSpreadsheet(file: File): Promise<SheetData[]> {
  const XLSX = await import("xlsx");
  const wb = XLSX.read(new Uint8Array(await file.arrayBuffer()), { type: "array", cellDates: false });
  const out: SheetData[] = [];
  for (const name of wb.SheetNames) {
    const ws = wb.Sheets[name];
    if (!ws || !ws["!ref"]) continue;
    const range = XLSX.utils.decode_range(ws["!ref"]);
    const rows: string[][] = [];
    for (let r = range.s.r; r <= range.e.r; r++) {
      const row: string[] = [];
      for (let c = range.s.c; c <= range.e.c; c++) {
        const cell = ws[XLSX.utils.encode_cell({ r, c })];
        let v = "";
        if (cell) {
          // Saat biçimli sayısal hücreler: 24 saat formatına çevir (AM/PM karışıklığı olmasın)
          if (cell.t === "n" && typeof cell.v === "number" && cell.v >= 0 && cell.v < 1 && /:/.test(cell.w ?? "")) v = fractionToTime(cell.v);
          else v = String(cell.w ?? cell.v ?? "");
        }
        row.push(v.replace(/\r/g, ""));
      }
      rows.push(row);
    }
    // Izgara + birleştirilmiş hücreler
    const covered = new Set<string>();
    const cells: Cell[] = [];
    for (const m of ws["!merges"] ?? []) {
      const r = m.s.r - range.s.r;
      const c = m.s.c - range.s.c;
      cells.push({ r, c, rowSpan: m.e.r - m.s.r + 1, colSpan: m.e.c - m.s.c + 1, text: rows[r]?.[c] ?? "", conf: 100 });
      for (let i = m.s.r; i <= m.e.r; i++) for (let k = m.s.c; k <= m.e.c; k++) covered.add(`${i - range.s.r},${k - range.s.c}`);
    }
    rows.forEach((row, r) =>
      row.forEach((text, c) => {
        if (!covered.has(`${r},${c}`)) cells.push({ r, c, rowSpan: 1, colSpan: 1, text, conf: 100 });
      }),
    );
    out.push({ name, rows, grid: { rows: rows.length, cols: rows[0]?.length ?? 0, cells } });
  }
  return out;
}
