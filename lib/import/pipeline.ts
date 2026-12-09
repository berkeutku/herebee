/**
 * Dosyadan ders listesine giden akış. Kaynağa göre okuyucuyu seçer, birden fazla çözümleme
 * yöntemini dener ve en çok geçerli ders saati üreteni seçer.
 *
 * Kullanılan yöntemler kural tabanlıdır (yapay zekâ yok):
 *  - tablo-cizgileri: kenarlıklı tablolar, birleştirilmiş hücreler dahil
 *  - tablo-hizalama: kenarlıksız tablolar; gün başlıkları ve saat etiketlerinin hizasından
 *  - liste: satır satır yazılmış programlar
 *  - excel-tablo / excel-liste: hücreler doğrudan okunur
 */
import {
  analyzeGradeGrid,
  analyzeGrid,
  findGradeHeader,
  gradeLabel,
  gridFromAnchors,
  gridFromRects,
  groupLines,
  groupCourses,
  parseLines,
  parseTableWithHeaders,
  resultScore,
  type Grid,
  type ParseResult,
  type Token,
} from "./core";
import {
  detectBoxes,
  detectGrid,
  detectTextBlocks,
  eraseGridLines,
  flattenBackground,
  invertDarkCells,
  normalizeBoxes,
  prepareImage,
  cropImage,
  type Box,
  type CropRect,
} from "./image";
import { ocrCells, ocrTokens, readPdf, readSpreadsheet, type Progress } from "./readers";
import type { DetectedGrid } from "./image";

export type SourceKind = "image" | "pdf" | "excel";

export type OcrReport = {
  engine: "tesseract" | "pdf-metin" | "excel";
  words: number;
  avgConf: number | null; // 0-100
  lowConfWords: number;
  steps: string[]; // uygulanan görüntü iyileştirmeleri
  tableLinesFound: boolean;
  pages: number;
};

export type ImportOutput = {
  result: ParseResult;
  ocr: OcrReport;
  previews: string[]; // işlenmiş görüntü önizlemeleri (data URL)
  rawText: string; // OCR'ın okuduğu ham metin (kullanıcı kontrol edebilsin)
  /** Sınıf sütunlu bölüm programı: başka bir sınıf seçilince yeniden çözümlemek için */
  gradeGrids: Grid[];
  /** Görüntüden okunan bölüm programlarında yalnızca gereken sütunlar okunur; diğerleri istenince */
  lazy: LazyGrade[];
};

type LazyGrade = {
  canvas: HTMLCanvasElement;
  grid: DetectedGrid;
  tokens: Token[];
  readCols: Set<number>;
  headerRow: number;
  gradeCols: Map<number, number>; // sütun → sınıf
  gi: number; // gradeGrids içindeki yeri
};

/** Başlığın altında, verilen sütunlara değen hücreler */
function rectsForCols(rects: DetectedGrid["rects"], cols: Set<number>, headerRow: number) {
  return rects.filter((r) => r.r > headerRow && [...cols].some((c) => c >= r.c && c < r.c + r.colSpan));
}

/**
 * Bölüm programında başka bir sınıf seçildi. PDF metni / Excel'de yeniden okuma gerekmez;
 * fotoğrafta o sınıfın sütunu henüz okunmadıysa yalnızca o sütun okunur.
 */
export async function analyzeForGrade(out: ImportOutput, grade: number, onProgress: Progress): Promise<ParseResult> {
  for (const lz of out.lazy) {
    const col = [...lz.gradeCols].find(([, n]) => n === grade)?.[0];
    if (col === undefined || lz.readCols.has(col)) continue;
    const rects = rectsForCols(lz.grid.rects, new Set([col]), lz.headerRow).filter(
      (r) => !(r.c <= Math.min(...lz.readCols) && r.c + r.colSpan > Math.max(...lz.readCols)),
    );
    lz.tokens = lz.tokens.concat(await ocrCells(lz.canvas, rects, onProgress));
    lz.readCols.add(col);
    if (lz.gi >= 0) out.gradeGrids[lz.gi] = gridFromRects(lz.grid.rects, lz.grid.rows, lz.grid.cols, lz.tokens);
  }
  const parts = out.gradeGrids.map((g) => analyzeGradeGrid(g, grade)).filter((r): r is ParseResult => !!r);
  return parts.length ? { ...mergeResults(parts), grades: parts[0].grades, grade } : out.result;
}

export function sourceKind(file: File): SourceKind | null {
  const n = file.name.toLowerCase();
  if (file.type.startsWith("image/") || /\.(jpe?g|png|webp|heic|heif|bmp)$/.test(n)) return "image";
  if (file.type === "application/pdf" || n.endsWith(".pdf")) return "pdf";
  if (/\.(xlsx|xls|ods|csv)$/.test(n) || file.type.includes("spreadsheet") || file.type.includes("excel") || file.type === "text/csv")
    return "excel";
  return null;
}

const empty = (method: ParseResult["method"]): ParseResult => ({
  method,
  courses: [],
  match: { daysFound: [], timeRows: 0, cellsRead: 0, cellsUnclear: 0 },
  warnings: [],
});

/** Bir sayfanın (görüntü) kelimelerinden en iyi çözümlemeyi seçer. */
function analyzeTokens(
  tokens: Token[],
  grid: ReturnType<typeof detectGrid>,
  boxes: Box[],
  ctx: { grade: number | null; gradeGrids: Grid[] },
): ParseResult {
  const candidates: ParseResult[] = [];
  let bordered: ParseResult | null = null;
  if (grid) {
    const g = gridFromRects(grid.rects, grid.rows, grid.cols, tokens);
    // Bölüm programı (1.SINIF, 2.SINIF... sütunları): yalnızca kullanıcının sınıfı okunur
    const byGrade = analyzeGradeGrid(g, ctx.grade);
    if (byGrade) {
      ctx.gradeGrids.push(g);
      return byGrade;
    }
    bordered = analyzeGrid(g, "tablo-cizgileri");
    if (bordered) candidates.push(bordered);
  }
  const anchors = gridFromAnchors(tokens, boxes);
  if (anchors) {
    const r = analyzeGrid(anchors, "tablo-hizalama");
    if (r) candidates.push(r);
  }
  const lines = groupLines(tokens).map((l) => ({
    text: l.map((t) => t.text).join(" "),
    conf: Math.min(...l.map((t) => t.conf)),
  }));
  candidates.push(parseLines(lines));
  // Kenarlıklar gerçek hücre sınırlarını (birleşik hücreler dahil) verir. Diğer yöntemler kadar
  // gün ve saat satırı bulduysa en güvenilir sonuç odur; eksik çizgi bulunduysa (ör. boşluklarla
  // ayrılmış hücreler) puanı en yüksek yöntem seçilir.
  if (bordered && bordered.courses.length > 0) {
    const others = candidates.filter((c) => c !== bordered);
    const maxTime = Math.max(0, ...others.map((c) => c.match.timeRows));
    const maxDays = Math.max(0, ...others.map((c) => c.match.daysFound.length));
    if (bordered.match.timeRows >= maxTime && bordered.match.daysFound.length >= maxDays) return bordered;
  }
  return candidates.reduce((best, r) => (resultScore(r) > resultScore(best) ? r : best), candidates[0]);
}

function mergeResults(parts: ParseResult[]): ParseResult {
  if (parts.length === 1) return parts[0];
  const base = parts.reduce((best, r) => (resultScore(r) > resultScore(best) ? r : best), parts[0]);
  return {
    method: base.method,
    courses: groupCourses(parts.flatMap((p) => p.courses)),
    match: {
      daysFound: [...new Set(parts.flatMap((p) => p.match.daysFound))].sort(),
      timeRows: parts.reduce((n, p) => n + p.match.timeRows, 0),
      cellsRead: parts.reduce((n, p) => n + p.match.cellsRead, 0),
      cellsUnclear: parts.reduce((n, p) => n + p.match.cellsUnclear, 0),
    },
    warnings: [...new Set(parts.flatMap((p) => p.warnings))],
    grades: parts.find((p) => p.grades)?.grades,
    grade: parts.find((p) => p.grades)?.grade,
  };
}

function ocrStats(tokens: Token[]) {
  const words = tokens.length;
  return {
    words,
    avgConf: words ? Math.round(tokens.reduce((a, t) => a + t.conf, 0) / words) : null,
    lowConfWords: tokens.filter((t) => t.conf < 60).length,
  };
}

function previewOf(canvas: HTMLCanvasElement) {
  const max = 1400;
  const s = Math.min(1, max / Math.max(canvas.width, canvas.height));
  const c = document.createElement("canvas");
  c.width = Math.round(canvas.width * s);
  c.height = Math.round(canvas.height * s);
  c.getContext("2d")!.drawImage(canvas, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.8);
}

/** Bir görüntüyü (fotoğraf, ekran görüntüsü ya da taranmış PDF sayfası) işler. */
async function processCanvasOrBlob(source: Blob | HTMLCanvasElement, rotation: number, onProgress: Progress, grade: number | null) {
  onProgress("Görüntü iyileştiriliyor", null);
  const prep = await prepareImage(source, rotation);
  onProgress("Tablo çizgileri aranıyor", null);
  const grid = detectGrid(prep.gray, prep.width, prep.height);
  const boxes = detectBoxes(prep.gray, prep.width, prep.height);
  const steps = [...prep.steps];
  if (boxes.length >= 2 && !grid) steps.push(`${boxes.length} dolgulu ders kutusu bulundu`);
  if (grid) {
    steps.push(`Tablo çizgileri bulundu (${grid.rows} satır × ${grid.cols} sütun)`);
    const inv = invertDarkCells(prep.canvas, prep.gray, grid);
    if (inv) steps.push(`${inv} koyu zeminli hücre okunabilir hale getirildi`);
    eraseGridLines(prep.canvas, grid);
  }
  const colored = normalizeBoxes(prep.canvas, boxes);
  if (colored) steps.push(`${colored} renkli kutunun yazısı okunabilir hale getirildi`);
  flattenBackground(prep.canvas);
  steps.push("Arka plan ve gölgeler düzleştirildi");
  // Tablo çizgisi varsa hücre hücre, yoksa metin öbeği öbek okunur
  let usedGrid = grid;
  let tokens: Token[] = [];
  let lazy: LazyGrade | null = null;
  if (grid) {
    // Önce başlık satırları: bölüm programıysa (1.SINIF, 2.SINIF...) yalnızca gereken sütunlar okunur
    const head = await ocrCells(prep.canvas, grid.rects.filter((r) => r.r <= 3), onProgress);
    const hdr = findGradeHeader(gridFromRects(grid.rects, grid.rows, grid.cols, head));
    if (hdr) {
      const first = Math.min(...hdr.cols.keys());
      const cols = new Set([...Array(first).keys()]); // gün ve saat sütunları
      const target = [...hdr.cols].find(([, n]) => n === grade)?.[0];
      if (target !== undefined) cols.add(target);
      tokens = head.concat(await ocrCells(prep.canvas, rectsForCols(grid.rects, cols, hdr.row), onProgress));
      lazy = { canvas: prep.canvas, grid, tokens, readCols: cols, headerRow: hdr.row, gradeCols: hdr.cols, gi: -1 };
      steps.push(
        target !== undefined
          ? `Bölüm programı: yalnızca ${gradeLabel(grade!)} sütunu okundu`
          : "Bölüm programı: sınıf sütunları bulundu, sınıfını seçmen bekleniyor",
      );
    } else if (grid.rects.length <= 150) {
      tokens = head.concat(await ocrCells(prep.canvas, grid.rects.filter((r) => r.r > 3), onProgress));
    }
  }
  if (grid && !lazy && tokens.length) {
    // Çizgiler bulundu ama hücrelerden gün/saat başlığı çıkmadıysa çizgi tespiti yanılmıştır:
    // hücre bölmesi yazıları kesmiş olabilir, metin öbekleriyle yeniden okunur
    const cg = gridFromRects(grid.rects, grid.rows, grid.cols, tokens);
    const check = analyzeGrid(cg, "tablo-cizgileri");
    if ((!check || check.courses.length === 0) && !findGradeHeader(cg)) {
      usedGrid = null;
      tokens = [];
    }
  }
  if (!tokens.length) {
    const blocks = detectTextBlocks(prep.canvas);
    if (blocks.length <= 150) tokens = await ocrCells(prep.canvas, blocks, onProgress);
  }
  // Öbekler de gün ve saat vermediyse tüm sayfa tek seferde okunur
  const cellText = tokens.map((t) => t.text).join(" ");
  if (!/\d{1,2}[:.]\d{2}/.test(cellText) || tokens.length < 8) tokens = await ocrTokens(prep.canvas, onProgress);
  onProgress("Tablo yapısı çözümleniyor", null);
  return { tokens, grid: usedGrid, boxes, steps, preview: previewOf(prep.canvas), lazy };
}

export async function importFile(
  file: File,
  opts: { rotation?: number; grade?: number | null; crop?: CropRect | null; onProgress: Progress },
): Promise<ImportOutput> {
  const kind = sourceKind(file);
  const { onProgress } = opts;
  const ctx = { grade: opts.grade ?? null, gradeGrids: [] as Grid[] };
  const lazy: LazyGrade[] = [];
  const keepLazy = (l: LazyGrade | null, before: number) => {
    if (!l) return;
    l.gi = ctx.gradeGrids.length > before ? ctx.gradeGrids.length - 1 : -1;
    lazy.push(l);
  };
  if (!kind) throw new Error("Bu dosya türü desteklenmiyor. JPG, PNG, PDF veya Excel (XLSX) yükle.");

  if (kind === "excel") {
    onProgress("Excel hücreleri okunuyor", null);
    const sheets = await readSpreadsheet(file);
    let best: ParseResult | null = null;
    for (const s of sheets) {
      const byGrade = analyzeGradeGrid(s.grid, ctx.grade);
      if (byGrade) {
        ctx.gradeGrids.push(s.grid);
        if (!best || best.method !== "sinif-sutunlu" || byGrade.courses.length > best.courses.length) best = byGrade;
        continue;
      }
      const candidates = [parseTableWithHeaders(s.rows), analyzeGrid(s.grid, "excel-tablo")];
      for (const c of candidates) if (resultScore(c) > resultScore(best)) best = c;
    }
    const rawText = sheets.map((s) => `# ${s.name}\n` + s.rows.map((r) => r.filter(Boolean).join(" | ")).filter(Boolean).join("\n")).join("\n\n");
    return {
      result: best ?? empty("excel-tablo"),
      ocr: { engine: "excel", words: 0, avgConf: null, lowConfWords: 0, steps: [`${sheets.length} sayfa okundu`], tableLinesFound: true, pages: sheets.length },
      previews: [],
      rawText,
      gradeGrids: ctx.gradeGrids,
      lazy,
    };
  }

  if (kind === "pdf") {
    const pages = await readPdf(file, onProgress);
    const parts: ParseResult[] = [];
    const all: Token[] = [];
    const steps: string[] = [];
    const previews: string[] = [];
    let usedOcr = false;
    let linesFound = false;
    for (const [i, page] of pages.entries()) {
      if (page.tokens) {
        // Metin katmanı var: OCR'a gerek yok, sadece tablo çizgilerini görüntüden bul
        const prep = await prepareImage(page.canvas, 0);
        const sx = prep.width / page.canvas.width;
        const sy = prep.height / page.canvas.height;
        const toks = page.tokens.map((t) => ({ ...t, x0: t.x0 * sx, x1: t.x1 * sx, y0: t.y0 * sy, y1: t.y1 * sy }));
        const grid = detectGrid(prep.gray, prep.width, prep.height);
        linesFound ||= !!grid;
        parts.push(analyzeTokens(toks, grid, detectBoxes(prep.gray, prep.width, prep.height), ctx));
        all.push(...toks);
        previews.push(previewOf(prep.canvas));
        steps.push(`Sayfa ${i + 1}: metin katmanı okundu${grid ? ", tablo çizgileri bulundu" : ""}`);
      } else {
        usedOcr = true;
        const r = await processCanvasOrBlob(page.canvas, opts.rotation ?? 0, (s, p) => onProgress(`Sayfa ${i + 1}: ${s}`, p), ctx.grade);
        linesFound ||= !!r.grid;
        const before = ctx.gradeGrids.length;
        parts.push(analyzeTokens(r.tokens, r.grid, r.boxes, ctx));
        keepLazy(r.lazy, before);
        all.push(...r.tokens);
        previews.push(r.preview);
        steps.push(`Sayfa ${i + 1}: metin katmanı yok, OCR uygulandı`, ...r.steps);
      }
    }
    const st = ocrStats(all);
    return {
      result: mergeResults(parts),
      ocr: { engine: usedOcr ? "tesseract" : "pdf-metin", ...st, avgConf: usedOcr ? st.avgConf : null, steps, tableLinesFound: linesFound, pages: pages.length },
      previews,
      rawText: groupLines(all).map((l) => l.map((t) => t.text).join(" ")).join("\n"),
      gradeGrids: ctx.gradeGrids,
      lazy,
    };
  }

  // Görüntü
  // Alan seçildiyse yalnızca o kısım okunur (döndürme kırpmadan önce uygulanır)
  const source = opts.crop ? await cropImage(file, opts.rotation ?? 0, opts.crop) : file;
  const r = await processCanvasOrBlob(source, opts.crop ? 0 : (opts.rotation ?? 0), onProgress, ctx.grade);
  if (opts.crop) r.steps.unshift("Seçtiğin alan kesildi ve büyütüldü");
  const result = analyzeTokens(r.tokens, r.grid, r.boxes, ctx);
  keepLazy(r.lazy, 0);
  return {
    result,
    ocr: { engine: "tesseract", ...ocrStats(r.tokens), steps: r.steps, tableLinesFound: !!r.grid, pages: 1 },
    previews: [r.preview],
    rawText: groupLines(r.tokens).map((l) => l.map((t) => t.text).join(" ")).join("\n"),
    gradeGrids: ctx.gradeGrids,
    lazy,
  };
}
