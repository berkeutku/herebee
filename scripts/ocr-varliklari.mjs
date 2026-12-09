// OCR ve PDF için gereken dosyaları node_modules'tan public/ocr klasörüne kopyalar.
// Böylece Tesseract.js ve PDF.js hiçbir dış CDN'e istek atmadan, kendi sitemizden çalışır.
// npm install sonrasında ve build öncesinde otomatik çalışır (package.json → postinstall / prebuild).
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const out = join(process.cwd(), "public", "ocr");
mkdirSync(out, { recursive: true });

const pkgDir = (name) => dirname(require.resolve(`${name}/package.json`));

const files = [
  // Tesseract işçisi
  [join(pkgDir("tesseract.js"), "dist", "worker.min.js"), "worker.min.js"],
  // OCR çekirdeği (tarayıcı desteğine göre biri seçilir; sadece LSTM sürümleri)
  [join(pkgDir("tesseract.js-core"), "tesseract-core-relaxedsimd-lstm.wasm.js"), "tesseract-core-relaxedsimd-lstm.wasm.js"],
  [join(pkgDir("tesseract.js-core"), "tesseract-core-simd-lstm.wasm.js"), "tesseract-core-simd-lstm.wasm.js"],
  [join(pkgDir("tesseract.js-core"), "tesseract-core-lstm.wasm.js"), "tesseract-core-lstm.wasm.js"],
  // Türkçe dil modeli
  [join(pkgDir("@tesseract.js-data/tur"), "4.0.0_best_int", "tur.traineddata.gz"), "tur.traineddata.gz"],
  // PDF.js işçisi
  [join(pkgDir("pdfjs-dist"), "legacy", "build", "pdf.worker.min.mjs"), "pdf.worker.min.mjs"],
];

let copied = 0;
for (const [src, name] of files) {
  if (!existsSync(src)) {
    console.warn(`[ocr] bulunamadı: ${src}`);
    continue;
  }
  copyFileSync(src, join(out, name));
  copied++;
}
console.log(`[ocr] ${copied}/${files.length} dosya public/ocr klasörüne kopyalandı.`);
