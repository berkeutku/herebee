/**
 * Sınav programı dosyasını cihazda okur ve konumlu kelimelere çevirir.
 * Ders programındaki okuyucuları kullanır: PDF metin katmanı, gerekirse OCR (tesseract), Excel hücreleri.
 * Dosya hiçbir yere gönderilmez.
 */

import type { Token } from "./core";
import { cellsToTokens } from "./exams";
import { flattenBackground, prepareImage, type CropRect, cropImage } from "./image";
import { ocrTokens, readPdf, type Progress } from "./readers";
import { sourceKind } from "./pipeline";

const pad = (n: number) => String(n).padStart(2, "0");

/** Excel seri tarihi (1900 sistemi) → "gg.aa.yyyy" (+ saat) */
function serialToText(v: number) {
  const ms = Math.round((v - 25569) * 86400000);
  const d = new Date(ms);
  const date = `${pad(d.getUTCDate())}.${pad(d.getUTCMonth() + 1)}.${d.getUTCFullYear()}`;
  const mins = Math.round((v % 1) * 1440);
  return mins ? `${date} ${pad(Math.floor(mins / 60) % 24)}:${pad(mins % 60)}` : date;
}

async function readSheetTokens(file: File): Promise<Token[][]> {
  const XLSX = await import("xlsx");
  const csv = /\.csv$/i.test(file.name) || file.type === "text/csv";
  // CSV'de metin olduğu gibi kalsın ("12.01.2027" Amerikan tarihine çevrilmesin)
  const wb = XLSX.read(new Uint8Array(await file.arrayBuffer()), { type: "array", raw: csv, cellNF: true });
  const pages: Token[][] = [];
  for (const name of wb.SheetNames) {
    const ws = wb.Sheets[name];
    if (!ws || !ws["!ref"]) continue;
    const range = XLSX.utils.decode_range(ws["!ref"]);
    const span = new Map<string, number>();
    for (const m of ws["!merges"] ?? []) span.set(`${m.s.r},${m.s.c}`, m.e.c - m.s.c + 1);
    const cells: { r: number; c: number; colSpan: number; text: string }[] = [];
    for (let r = range.s.r; r <= Math.min(range.e.r, range.s.r + 400); r++) {
      for (let c = range.s.c; c <= Math.min(range.e.c, range.s.c + 40); c++) {
        const cell = ws[XLSX.utils.encode_cell({ r, c })];
        if (!cell) continue;
        let text = "";
        if (cell.t === "n" && typeof cell.v === "number") {
          const fmt = String(cell.z ?? "");
          if (cell.v >= 0 && cell.v < 1 && /h|:/i.test(fmt + (cell.w ?? ""))) {
            const mins = Math.round(cell.v * 1440);
            text = `${pad(Math.floor(mins / 60) % 24)}:${pad(mins % 60)}`;
          } else if (cell.v > 30000 && cell.v < 60000 && (XLSX.SSF.is_date(fmt) || /\d[/.-]\d/.test(cell.w ?? "")))
            text = serialToText(cell.v);
          else text = String(cell.w ?? cell.v);
        } else text = String(cell.w ?? cell.v ?? "");
        cells.push({ r: r - range.s.r, c: c - range.s.c, colSpan: span.get(`${r},${c}`) ?? 1, text });
      }
    }
    pages.push(cellsToTokens(cells));
  }
  return pages;
}

async function ocrImage(source: Blob | HTMLCanvasElement, rotation: number, onProgress: Progress) {
  onProgress("Görüntü iyileştiriliyor", null);
  const prep = await prepareImage(source, rotation);
  flattenBackground(prep.canvas);
  return ocrTokens(prep.canvas, onProgress);
}

/** Dosyayı okur: her sayfa / Excel sayfası ayrı kelime listesi */
export async function readExamFile(
  file: File,
  opts: { rotation: number; crop: CropRect | null; onProgress: Progress },
): Promise<{ pages: Token[][]; source: "excel" | "pdf-metin" | "ocr" }> {
  const kind = sourceKind(file);
  if (!kind) throw new Error("Bu dosya türü desteklenmiyor. JPG, PNG, PDF veya Excel (XLSX) yükle.");
  if (kind === "excel") {
    opts.onProgress("Excel hücreleri okunuyor", null);
    return { pages: await readSheetTokens(file), source: "excel" };
  }
  if (kind === "pdf") {
    const pdf = await readPdf(file, opts.onProgress, 6);
    const pages: Token[][] = [];
    let ocr = false;
    for (const [i, p] of pdf.entries()) {
      if (p.tokens) pages.push(p.tokens);
      else {
        ocr = true;
        pages.push(await ocrImage(p.canvas, opts.rotation, (s, r) => opts.onProgress(`Sayfa ${i + 1}: ${s}`, r)));
      }
    }
    return { pages, source: ocr ? "ocr" : "pdf-metin" };
  }
  const src = opts.crop ? await cropImage(file, opts.rotation, opts.crop) : file;
  return { pages: [await ocrImage(src, opts.crop ? 0 : opts.rotation, opts.onProgress)], source: "ocr" };
}
