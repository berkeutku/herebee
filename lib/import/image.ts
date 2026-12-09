/**
 * Tarayıcıda görüntü hazırlama: yön (EXIF + elle döndürme), ölçek, gri ton, kontrast,
 * koyu tema tespiti, eğiklik düzeltme ve tablo çizgisi tespiti.
 * Hiçbir görüntü sunucuya gönderilmez.
 */

export type Prepared = {
  canvas: HTMLCanvasElement;
  gray: Uint8ClampedArray; // canvas'ın gri ton kopyası (çizgi tespiti için)
  width: number;
  height: number;
  steps: string[]; // kullanıcıya gösterilen yapılan iyileştirmeler
};

export type GridRect = { r: number; c: number; rowSpan: number; colSpan: number; x0: number; y0: number; x1: number; y1: number };
export type DetectedGrid = { rows: number; cols: number; rects: GridRect[]; xs: number[]; ys: number[] };

function makeCanvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

async function decode(source: Blob | HTMLCanvasElement): Promise<CanvasImageSource & { width: number; height: number }> {
  if (source instanceof HTMLCanvasElement) return source;
  try {
    // EXIF yönünü uygular (telefon fotoğrafları)
    return await createImageBitmap(source, { imageOrientation: "from-image" });
  } catch {
    const url = URL.createObjectURL(source);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

/** Görüntüyü OCR'a hazırlar. rotation: kullanıcının seçtiği 0/90/180/270. */
export async function prepareImage(source: Blob | HTMLCanvasElement, rotation = 0): Promise<Prepared> {
  const steps: string[] = [];
  const img = await decode(source);
  const rot = ((rotation % 360) + 360) % 360;
  const sw = rot % 180 === 0 ? img.width : img.height;
  const sh = rot % 180 === 0 ? img.height : img.width;

  // Ölçek: küçük ekran görüntülerini büyüt (OCR küçük yazıda zorlanır), çok büyükleri küçült (bellek)
  let scale = 1;
  const minSide = Math.min(sw, sh);
  const maxSide = Math.max(sw, sh);
  // Tesseract ~25-35 px yazı yüksekliğinde en iyi sonucu verir; ekran görüntüleri genelde daha küçüktür
  if (minSide < 1700) scale = Math.min(3, 1800 / minSide);
  if (maxSide * scale > 4200) scale = 4200 / maxSide;
  if (scale > 1.05) steps.push(`Çözünürlük ${scale.toFixed(1)}x artırıldı`);
  if (scale < 0.95) steps.push("Çok büyük görsel küçültüldü");
  if (rot) steps.push(`${rot}° döndürüldü`);

  let canvas = makeCanvas(sw * scale, sh * scale);
  let ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((rot * Math.PI) / 180);
  const dw = img.width * scale;
  const dh = img.height * scale;
  ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  // Gri ton + kontrast germe
  let data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  let gray = toGray(data);
  const mean = gray.reduce((a, b) => a + b, 0) / gray.length;
  if (mean < 110) {
    for (let i = 0; i < gray.length; i++) gray[i] = 255 - gray[i];
    steps.push("Koyu tema algılandı, renkler ters çevrildi");
  }
  if (stretchContrast(gray)) steps.push("Kontrast iyileştirildi");
  writeGray(data, gray);
  ctx.putImageData(data, 0, 0);

  // Eğiklik düzeltme (fotoğraflar için)
  const angle = estimateSkew(gray, canvas.width, canvas.height);
  if (Math.abs(angle) >= 0.4) {
    const rotated = makeCanvas(canvas.width, canvas.height);
    const rctx = rotated.getContext("2d", { willReadFrequently: true })!;
    rctx.fillStyle = "#fff";
    rctx.fillRect(0, 0, rotated.width, rotated.height);
    rctx.translate(rotated.width / 2, rotated.height / 2);
    rctx.rotate((-angle * Math.PI) / 180);
    rctx.drawImage(canvas, -canvas.width / 2, -canvas.height / 2);
    canvas = rotated;
    ctx = rctx;
    data = ctx.getImageData(0, 0, canvas.width, canvas.height);
    gray = toGray(data);
    steps.push(`Eğiklik düzeltildi (${angle > 0 ? "+" : ""}${angle.toFixed(1)}°)`);
  }

  return { canvas, gray, width: canvas.width, height: canvas.height, steps };
}

function toGray(d: ImageData) {
  const g = new Uint8ClampedArray(d.width * d.height);
  for (let i = 0, j = 0; i < d.data.length; i += 4, j++) {
    // Renkli arka planları açık göstermek için parlaklık
    g[j] = 0.299 * d.data[i] + 0.587 * d.data[i + 1] + 0.114 * d.data[i + 2];
  }
  return g;
}

function writeGray(d: ImageData, g: Uint8ClampedArray) {
  for (let i = 0, j = 0; i < d.data.length; i += 4, j++) {
    d.data[i] = d.data[i + 1] = d.data[i + 2] = g[j];
    d.data[i + 3] = 255;
  }
}

/** %1 ve %99 dilimlerine göre kontrastı gerer. Değişiklik yaptıysa true. */
function stretchContrast(g: Uint8ClampedArray) {
  const hist = new Uint32Array(256);
  for (const v of g) hist[v]++;
  const n = g.length;
  let lo = 0;
  let hi = 255;
  for (let acc = 0; lo < 255; lo++) if ((acc += hist[lo]) > n * 0.01) break;
  for (let acc = 0; hi > 0; hi--) if ((acc += hist[hi]) > n * 0.01) break;
  if (hi - lo < 20 || (lo < 15 && hi > 240)) return false;
  const k = 255 / (hi - lo);
  for (let i = 0; i < n; i++) g[i] = Math.max(0, Math.min(255, (g[i] - lo) * k));
  return true;
}

/** Yatay izdüşüm varyansını en büyük yapan açıyı bulur (-6°…+6°). */
function estimateSkew(g: Uint8ClampedArray, w: number, h: number) {
  const step = Math.max(1, Math.floor(Math.max(w, h) / 900));
  const pts: number[] = [];
  for (let y = 0; y < h; y += step)
    for (let x = 0; x < w; x += step) if (g[y * w + x] < 110) pts.push(x, y);
  if (pts.length < 400) return 0;
  let best = 0;
  let bestScore = -1;
  for (let a = -6; a <= 6.001; a += 0.25) {
    const t = Math.tan((a * Math.PI) / 180);
    const bins = new Map<number, number>();
    for (let i = 0; i < pts.length; i += 2) {
      const b = Math.round((pts[i + 1] - pts[i] * t) / step);
      bins.set(b, (bins.get(b) ?? 0) + 1);
    }
    let s = 0;
    for (const v of bins.values()) s += v * v;
    if (s > bestScore) {
      bestScore = s;
      best = a;
    }
  }
  // Küçük farklarda döndürme (ekran görüntüleri düz)
  return Math.abs(best) < 0.4 ? 0 : best;
}

/* ------------------------------ Tablo çizgisi tespiti ------------------------------ */

type Line = { pos: number; from: number; to: number };

function median(a: number[]) {
  const s = [...a].sort((x, y) => x - y);
  return s.length ? s[Math.floor(s.length / 2)] : 0;
}

/**
 * Kenarlıklı tabloların hücrelerini bulur; birleştirilmiş hücreleri (kenarlığı olmayan sınırları)
 * rowSpan / colSpan olarak döndürür. Kenarlıksız tablolarda null döner.
 */
export function detectGrid(g: Uint8ClampedArray, w: number, h: number): DetectedGrid | null {
  // Önce sabit eşikle (ekran görüntüleri, taramalar); bulunamazsa yerel kontrastla (gölgeli fotoğraflar)
  return detectGridWith(g, w, h, false) ?? detectGridWith(g, w, h, true);
}

function detectGridWith(g: Uint8ClampedArray, w: number, h: number, localMode: boolean): DetectedGrid | null {
  const bg = median(Array.from({ length: 2000 }, (_, i) => g[Math.floor((i / 2000) * g.length)]));
  // Yerel zemin: çevredeki en açık ton. Fotoğraflardaki gölge ve ışık farkında sabit eşik çizgileri
  // kaçırır; çizgi, yakın çevresinden belirgin koyu olan ince yapıdır.
  const thr = Math.min(bg - 28, 215);
  const local = new Uint8ClampedArray(localMode ? w * h : 0);
  if (localMode) {
    const t = new Uint8ClampedArray(w * h);
    for (let y = 0; y < h; y++) slide(g, t, w, 1, y * w, 8, true);
    for (let x = 0; x < w; x++) slide(t, local, h, w, x, 8, true);
  }
  const isLine = localMode
    ? (x: number, y: number) => {
        const i = y * w + x;
        return g[i] < 100 || (g[i] < local[i] - 30 && g[i] < 225);
      }
    : (x: number, y: number) => g[y * w + x] < thr;
  // Kenarlık, en az bir yanındaki zeminden belirgin koyu olmalı. Gri dolgulu bir hücrenin içi
  // (iki yanı da aynı tonda) kenarlık sayılmaz; böylece dolgulu birleşik hücreler bölünmez.
  const at = (x: number, y: number) => g[Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))];
  const isEdge = (x: number, y: number, horizontal: boolean) => {
    const v = g[y * w + x];
    if (!isLine(x, y)) return false;
    if (v < 100) return true; // koyu başlık bantları (sonradan ters çevrilir) her yerde ayırıcı sayılır
    const a = horizontal ? at(x, y - 6) : at(x - 6, y);
    const b = horizontal ? at(x, y + 6) : at(x + 6, y);
    return v < a - 18 || v < b - 18;
  };

  const thinCount = { h: 0, v: 0 };
  const collect = (horizontal: boolean, extent?: number, share = 0.5): Line[] => {
    const len = horizontal ? w : h;
    const count = horizontal ? h : w;
    // Dikey çizgiler tablonun yüksekliği kadar uzundur; tablo sayfanın küçük bir kısmı olabilir
    const minCover = extent ? Math.max(40, extent * share) : len * 0.3;
    // Gerçek çizgi en az bir hücre boyu kesintisizdir; alt alta hizalı rakamlar ("1", "0") kısa parçalardır
    const minRun = extent ? Math.max(60, extent * 0.15) : Math.max(60, len * 0.08);
    const raw: { pos: number; cover: number; from: number; to: number }[] = [];
    for (let p = 0; p < count; p++) {
      let cover = 0;
      let run = 0;
      let longest = 0;
      let from = -1;
      let to = -1;
      for (let q = 0; q < len; q++) {
        const on = horizontal ? isLine(q, p) : isLine(p, q);
        if (on) {
          run++;
          if (run === 25) {
            cover += 25;
            if (from < 0) from = q - 24;
          } else if (run > 25) cover++;
          if (run >= 25) to = q;
          if (run > longest) longest = run;
        } else run = 0;
      }
      if (cover >= minCover && longest >= minRun) raw.push({ pos: p, cover, from, to });
    }
    // Ardışık satırları tek çizgiye topla; kalın bantlar (dolu başlık) iki kenar çizgisi olur
    const lines: Line[] = [];
    let group: typeof raw = [];
    const flush = () => {
      if (!group.length) return;
      const thick = group.length;
      const from = Math.min(...group.map((x) => x.from));
      const to = Math.max(...group.map((x) => x.to));
      if (thick <= Math.max(6, len * 0.004)) {
        lines.push({ pos: Math.round((group[0].pos + group[thick - 1].pos) / 2), from, to });
        thinCount[horizontal ? "h" : "v"]++;
      }
      else {
        lines.push({ pos: group[0].pos, from, to });
        lines.push({ pos: group[thick - 1].pos, from, to });
      }
      group = [];
    };
    for (const r of raw) {
      if (group.length && r.pos - group[group.length - 1].pos > 2) flush();
      group.push(r);
    }
    flush();
    return lines;
  };

  const hLines = collect(true);
  const vLines = hLines.length >= 2 ? collect(false, hLines[hLines.length - 1].pos - hLines[0].pos) : [];
  if (hLines.length < 3 || vLines.length < 3) return null;
  // Gerçek tablo ince çizgilerden oluşur. Yalnızca kalın bantlar (renkli ders kutularının kenarları)
  // varsa bu bir çizgili tablo değildir; kutu düzeni olarak ayrıca ele alınır.
  if (thinCount.h < 2 || thinCount.v < 2) return null;

  // Birbirine çok yakın çizgileri birleştir
  const dedupe = (ls: Line[]) =>
    ls.reduce<Line[]>((acc, l) => {
      const prev = acc[acc.length - 1];
      if (prev && l.pos - prev.pos < Math.max(8, Math.min(w, h) * 0.008)) return acc;
      acc.push(l);
      return acc;
    }, []);
  let ys = dedupe(hLines).map((l) => l.pos);
  const xs = dedupe(vLines).map((l) => l.pos);
  if (ys.length < 3 || xs.length < 3) return null;

  // Satır ayırıcıları çoğu zaman yalnızca boş hücrelerde görünür (dolu ders kutuları üstünü örter),
  // bu yüzden tüm satır boyunca uzanmaz. En az iki hücreyi baştan sona geçen yatay çizgiler de eklenir.
  {
    const extra: number[] = [];
    let run: number[] = [];
    const flushRun = () => {
      if (run.length) extra.push(run[Math.floor(run.length / 2)]);
      run = [];
    };
    for (let y = ys[0] + 4; y < ys[ys.length - 1] - 4; y++) {
      let cellsCrossed = 0;
      for (let c = 0; c + 1 < xs.length && cellsCrossed < 2; c++) {
        const a0 = xs[c] + 6;
        const a1 = xs[c + 1] - 6;
        if (a1 - a0 < 20) continue;
        let ok = 0;
        for (let x = a0; x < a1; x++) if (isEdge(x, y, true)) ok++;
        if (ok / (a1 - a0) > 0.92) cellsCrossed++;
      }
      if (cellsCrossed >= 2) run.push(y);
      else flushRun();
    }
    flushRun();
    const add = extra.filter((y) => ys.every((v) => Math.abs(v - y) >= 8));
    if (add.length) ys = [...ys, ...add].sort((a, b) => a - b);
  }

  const rows = ys.length - 1;
  const cols = xs.length - 1;
  // Hücre sınırında kenarlık var mı?
  // Gerçek kenarlık kesintisiz bir çizgidir; sınıra denk gelen yazı (harf araları boş) çizgi sayılmaz
  const segOn = (horizontal: boolean, pos: number, a: number, b: number) => {
    const pad = Math.max(3, (b - a) * 0.08);
    let n = 0;
    let run = 0;
    let best = 0;
    for (let q = Math.round(a + pad); q < b - pad; q++) {
      n++;
      let hit = false;
      for (let d = -2; d <= 2 && !hit; d++) {
        const p = pos + d;
        if (horizontal ? p >= 0 && p < h && isEdge(q, p, true) : p >= 0 && p < w && isEdge(p, q, false)) hit = true;
      }
      run = hit ? run + 1 : 0;
      if (run > best) best = run;
    }
    return n > 0 && best / n > 0.85;
  };
  // Alt sınır (r→r+1) ve sağ sınır (c→c+1) var mı
  const bottom = (r: number, c: number) => segOn(true, ys[r + 1], xs[c], xs[c + 1]);
  const right = (r: number, c: number) => segOn(false, xs[c + 1], ys[r], ys[r + 1]);

  const taken = Array.from({ length: rows }, () => Array(cols).fill(false));
  const rects: GridRect[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      if (taken[r][c]) continue;
      let cs = 1;
      while (c + cs < cols && !right(r, c + cs - 1) && !taken[r][c + cs]) cs++;
      let rs = 1;
      outer: while (r + rs < rows) {
        for (let k = 0; k < cs; k++) if (bottom(r + rs - 1, c + k) || taken[r + rs][c + k]) break outer;
        rs++;
      }
      for (let i = 0; i < rs; i++) for (let k = 0; k < cs; k++) taken[r + i][c + k] = true;
      rects.push({ r, c, rowSpan: rs, colSpan: cs, x0: xs[c], y0: ys[r], x1: xs[c + cs], y1: ys[r + rs] });
    }
  // Tablo değilse (çok az hücre) vazgeç
  if (rects.length < 6) return null;
  return { rows, cols, rects, xs, ys };
}

/** Koyu zeminli hücrelerdeki (beyaz yazılı başlıklar) pikselleri ters çevirir; OCR'ı kolaylaştırır. */
export function invertDarkCells(canvas: HTMLCanvasElement, gray: Uint8ClampedArray, grid: DetectedGrid) {
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const w = canvas.width;
  let changed = 0;
  for (const r of grid.rects) {
    const x0 = Math.round(r.x0) + 3;
    const y0 = Math.round(r.y0) + 3;
    const x1 = Math.round(r.x1) - 3;
    const y1 = Math.round(r.y1) - 3;
    if (x1 <= x0 || y1 <= y0) continue;
    let sum = 0;
    let n = 0;
    for (let y = y0; y < y1; y += 3) for (let x = x0; x < x1; x += 3) {
      sum += gray[y * w + x];
      n++;
    }
    if (n && sum / n < 120) {
      const img = ctx.getImageData(x0, y0, x1 - x0, y1 - y0);
      for (let i = 0; i < img.data.length; i += 4) {
        img.data[i] = 255 - img.data[i];
        img.data[i + 1] = 255 - img.data[i + 1];
        img.data[i + 2] = 255 - img.data[i + 2];
      }
      ctx.putImageData(img, x0, y0);
      changed++;
    }
  }
  return changed;
}

/**
 * Tablo kenarlıklarını beyazla boyar; OCR'ın çizgileri "1", "|" ya da "l" diye okumasını önler.
 * Yalnızca gerçek hücre kenarları silinir (birleşik hücrelerin içi korunur). Çizginin kalınlığı
 * her noktada ölçülür: fotoğraflarda bulanık/kalın çizgiler de tamamen silinir, yazıya dokunulmaz.
 */
export function eraseGridLines(canvas: HTMLCanvasElement, grid: DetectedGrid) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const lum = (i: number) => (d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) / 3;
  const dark = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && lum(y * w + x) < 175;
  const white = (x: number, y: number) => {
    const i = (y * w + x) * 4;
    d[i] = d[i + 1] = d[i + 2] = 255;
  };
  const MAXT = 14; // bir kenarlıktan en fazla bu kadar piksel silinir
  // across: çizgiye dik yönde (x,y) noktasından başlayıp koyu pikselleri temizler
  const clearAcross = (x: number, y: number, horizontal: boolean) => {
    let start = -1;
    for (let k = 0; k <= 4 && start < 0; k++) {
      if (horizontal ? dark(x, y + k) : dark(x + k, y)) start = k;
      else if (horizontal ? dark(x, y - k) : dark(x - k, y)) start = -k;
    }
    if (start === -1 && !(horizontal ? dark(x, y - 1) : dark(x - 1, y))) return;
    for (const dir of [1, -1]) {
      for (let k = dir === 1 ? start : start - 1; Math.abs(k - start) <= MAXT; k += dir) {
        const px = horizontal ? x : x + k;
        const py = horizontal ? y + k : y;
        if (!dark(px, py)) break;
        white(px, py);
      }
    }
  };
  const seen = new Set<string>();
  for (const r of grid.rects) {
    const edges: [boolean, number, number, number][] = [
      [true, r.y0, r.x0, r.x1],
      [true, r.y1, r.x0, r.x1],
      [false, r.x0, r.y0, r.y1],
      [false, r.x1, r.y0, r.y1],
    ];
    for (const [horizontal, pos, a, b] of edges) {
      const key = `${horizontal}:${pos}:${a}:${b}`;
      if (seen.has(key)) continue;
      seen.add(key);
      for (let q = a - 3; q <= b + 3; q++) clearAcross(horizontal ? q : pos, horizontal ? pos : q, horizontal);
    }
  }
  ctx.putImageData(img, 0, 0);
}

/** van Herk / Gil-Werman: 1B boyutta O(n) kayan maksimum ya da minimum. */
function slide(src: Uint8ClampedArray, dst: Uint8ClampedArray, n: number, stride: number, off: number, r: number, isMax: boolean) {
  const k = 2 * r + 1;
  const g = new Uint8ClampedArray(n + k);
  const hh = new Uint8ClampedArray(n + k);
  const pick = isMax ? (a: number, b: number) => (a > b ? a : b) : (a: number, b: number) => (a < b ? a : b);
  const at = (i: number) => {
    const j = i - r;
    return src[off + (j < 0 ? 0 : j >= n ? n - 1 : j) * stride];
  };
  const len = n + 2 * r;
  for (let i = 0; i < len; i++) g[i] = i % k === 0 ? at(i) : pick(g[i - 1], at(i));
  for (let i = len - 1; i >= 0; i--) hh[i] = i % k === k - 1 || i === len - 1 ? at(i) : pick(hh[i + 1], at(i));
  for (let i = 0; i < n; i++) dst[off + i * stride] = pick(hh[i], g[i + 2 * r]);
}

/**
 * Arka planı düzleştirir: gri dolgulu hücreler, gölge ve ışık farkları beyaza çekilir, yazı koyu kalır.
 * Arka plan, yazıyı silen bir morfolojik kapama (yayma + aşındırma) ile tahmin edilir ve görüntü buna bölünür.
 * Fotoğraflarda ve gri zeminli hücrelerde Tesseract'ın tek eşikli ikilileştirmesinin kaçırdığı yazıları kurtarır.
 */
export function flattenBackground(canvas: HTMLCanvasElement) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const g = new Uint8ClampedArray(w * h);
  for (let i = 0; i < w * h; i++) g[i] = (d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) / 3;
  const r = Math.max(6, Math.round(Math.min(w, h) / 120)); // kalın harf gövdesinden geniş, hücreden dar
  const a = new Uint8ClampedArray(w * h);
  const b = new Uint8ClampedArray(w * h);
  // kapama = max (yazıyı siler) sonra min (hücre kenarlarına geri oturtur)
  for (let y = 0; y < h; y++) slide(g, a, w, 1, y * w, r, true);
  for (let x = 0; x < w; x++) slide(a, b, h, w, x, r, true);
  for (let y = 0; y < h; y++) slide(b, a, w, 1, y * w, r, false);
  for (let x = 0; x < w; x++) slide(a, b, h, w, x, r, false);
  for (let i = 0; i < w * h; i++) {
    const bg = Math.max(b[i], 40);
    const v = Math.min(255, (g[i] * 255) / bg);
    // açık gri gürültüyü beyaza at; yazıyı koyulaştırma (kalın harfler birbirine yapışır)
    const o = v > 235 ? 255 : v;
    d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = o;
  }
  ctx.putImageData(img, 0, 0);
}

export type Box = { x0: number; y0: number; x1: number; y1: number };

/**
 * Dolgulu kutuları bulur: renkli blok şeklindeki ders programları (uygulama ekran görüntüleri,
 * koyu tema) kenarlık çizmez; her ders, kapladığı saat kadar uzun bir kutudur.
 * Kutunun boyu, dersin kaç saat sürdüğünü gösterir. Arka plandan farklı, neredeyse tamamen dolu,
 * yeterince büyük bağlı bölgeler kutu sayılır; çizgi ağları ve tek tek harfler elenir.
 */
export function detectBoxes(gray: Uint8ClampedArray, w: number, h: number): Box[] {
  const f = 2; // yarı çözünürlükte çalış
  const W = Math.floor(w / f);
  const H = Math.floor(h / f);
  const bg = median(Array.from({ length: 2000 }, (_, i) => gray[Math.floor((i / 2000) * gray.length)]));
  const mask = new Uint8Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * f * w + x * f;
      const v = (gray[i] + gray[i + 1] + gray[i + w] + gray[i + w + 1]) / 4;
      if (Math.abs(v - bg) > 14) mask[y * W + x] = 1;
    }
  // Açma (aşındır + yay): ince çizgileri ve kutuları birbirine bağlayan ayırıcıları siler, kutular kalır
  {
    const m = new Uint8ClampedArray(W * H);
    for (let i = 0; i < W * H; i++) m[i] = mask[i] ? 255 : 0;
    const t = new Uint8ClampedArray(W * H);
    const r = 3;
    for (let y = 0; y < H; y++) slide(m, t, W, 1, y * W, r, false);
    for (let x = 0; x < W; x++) slide(t, m, H, W, x, r, false);
    for (let y = 0; y < H; y++) slide(m, t, W, 1, y * W, r, true);
    for (let x = 0; x < W; x++) slide(t, m, H, W, x, r, true);
    for (let i = 0; i < W * H; i++) mask[i] = m[i] ? 1 : 0;
  }
  const label = new Int32Array(W * H);
  const stack = new Int32Array(W * H);
  const boxes: Box[] = [];
  let id = 0;
  for (let s = 0; s < W * H; s++) {
    if (!mask[s] || label[s]) continue;
    id++;
    let sp = 0;
    stack[sp++] = s;
    label[s] = id;
    let n = 0;
    let x0 = W;
    let y0 = H;
    let x1 = 0;
    let y1 = 0;
    while (sp) {
      const p = stack[--sp];
      n++;
      const x = p % W;
      const y = (p - x) / W;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      const nb = [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, y > 0 ? p - W : -1, y < H - 1 ? p + W : -1];
      for (const q of nb)
        if (q >= 0 && mask[q] && !label[q]) {
          label[q] = id;
          stack[sp++] = q;
        }
    }
    const bw = x1 - x0 + 1;
    const bh = y1 - y0 + 1;
    const fill = n / (bw * bh);
    // Ders kutusu en az iki yazı satırı yüksekliğindedir; tek kelimelik lekeler (bulanık kalın yazı) kutu değildir
    if (bw * f >= 90 && bh * f >= 56 && fill > 0.8 && bw * bh < W * H * 0.4)
      boxes.push({ x0: x0 * f, y0: y0 * f, x1: (x1 + 1) * f, y1: (y1 + 1) * f });
  }
  return boxes;
}

/**
 * Kenarlıksız sayfalarda metin öbeklerini bulur (bir hücrenin satırları, bir saat etiketi...).
 * Mürekkep pikselleri kelime ve satır aralığı kadar genişletilir; birbirine değen parçalar tek öbek olur.
 * Her öbek ayrı okunur: tüm sayfayı tek seferde okumak, farklı hizadaki sütunlarda satırları bölebiliyor.
 */
export function detectTextBlocks(canvas: HTMLCanvasElement): Box[] {
  const w = canvas.width;
  const h = canvas.height;
  const d = canvas.getContext("2d", { willReadFrequently: true })!.getImageData(0, 0, w, h).data;
  const f = 2;
  const W = Math.floor(w / f);
  const H = Math.floor(h / f);
  const m = new Uint8ClampedArray(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = (y * f * w + x * f) * 4;
      if (d[i] < 140) m[y * W + x] = 255;
    }
  // Yatayda kelime aralığı, dikeyde satır aralığı kadar yay
  const t = new Uint8ClampedArray(W * H);
  const rx = Math.max(5, Math.round(W / 170));
  const ry = Math.max(4, Math.round(H / 220));
  for (let y = 0; y < H; y++) slide(m, t, W, 1, y * W, rx, true);
  for (let x = 0; x < W; x++) slide(t, m, H, W, x, ry, true);
  const label = new Int32Array(W * H);
  const stack = new Int32Array(W * H);
  const out: Box[] = [];
  let id = 0;
  for (let s = 0; s < W * H; s++) {
    if (!m[s] || label[s]) continue;
    id++;
    let sp = 0;
    stack[sp++] = s;
    label[s] = id;
    let x0 = W;
    let y0 = H;
    let x1 = 0;
    let y1 = 0;
    while (sp) {
      const p = stack[--sp];
      const x = p % W;
      const y = (p - x) / W;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      const nb = [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, y > 0 ? p - W : -1, y < H - 1 ? p + W : -1];
      for (const q of nb) {
        if (q >= 0 && m[q] && !label[q]) {
          label[q] = id;
          stack[sp++] = q;
        }
      }
    }
    // Genişletme payını geri al, okumaya biraz boşluk bırak
    const bx0 = Math.max(0, (x0 + rx) * f - 10);
    const by0 = Math.max(0, (y0 + ry) * f - 10);
    const bx1 = Math.min(w, (x1 - rx + 1) * f + 10);
    const by1 = Math.min(h, (y1 - ry + 1) * f + 10);
    if (bx1 - bx0 > 24 && by1 - by0 > 24) out.push({ x0: bx0, y0: by0, x1: bx1, y1: by1 });
  }
  return out;
}

/**
 * Renkli/dolgulu kutuların içini "beyaz zemin üstünde siyah yazı" haline getirir.
 * Uygulama ekran görüntülerinde yazı genelde renkli kutunun üstünde beyazdır; zemin rengi kutu içindeki
 * baskın ton kabul edilir ve her pikselin o tondan uzaklığı yazının koyuluğu olur (iki yön de çalışır).
 */
export function normalizeBoxes(canvas: HTMLCanvasElement, boxes: Box[]) {
  if (!boxes.length) return 0;
  const w = canvas.width;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  let n = 0;
  for (const b of boxes) {
    const x0 = Math.max(0, Math.round(b.x0));
    const y0 = Math.max(0, Math.round(b.y0));
    const bw = Math.min(w, Math.round(b.x1)) - x0;
    const bh = Math.min(canvas.height, Math.round(b.y1)) - y0;
    if (bw < 10 || bh < 10) continue;
    const img = ctx.getImageData(x0, y0, bw, bh);
    const d = img.data;
    const lum = new Uint8ClampedArray(bw * bh);
    const hist = new Uint32Array(256);
    for (let i = 0; i < lum.length; i++) {
      lum[i] = d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114;
      hist[lum[i]]++;
    }
    let fill = 0;
    for (let v = 1; v < 256; v++) if (hist[v] > hist[fill]) fill = v;
    // Zemin zaten açık ve yazı koyuysa dokunma
    if (fill > 200) continue;
    let maxDiff = 30;
    for (const v of lum) maxDiff = Math.max(maxDiff, Math.abs(v - fill));
    const k = 255 / (maxDiff * 0.8);
    // Kutunun kenarı ve yuvarlak köşeleri yazı değildir: kenardan içeri bir şerit beyaz bırakılır
    const ring = Math.max(5, Math.round(Math.min(bw, bh) * 0.03));
    for (let i = 0; i < lum.length; i++) {
      const x = i % bw;
      const y = (i - x) / bw;
      const edge = x < ring || y < ring || x >= bw - ring || y >= bh - ring;
      const o = edge ? 255 : Math.max(0, 255 - Math.abs(lum[i] - fill) * k);
      d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = o;
    }
    ctx.putImageData(img, x0, y0);
    n++;
  }
  return n;
}

export type CropRect = { x: number; y: number; w: number; h: number }; // 0-1 arası oranlar

/** Görüntüyü kullanıcının döndürdüğü yöne çevirir (önizleme ve kırpma aynı yönde olsun). */
export async function rotatedCanvas(source: Blob, rotation: number, maxSide = Infinity) {
  const img = await decode(source);
  const rot = ((rotation % 360) + 360) % 360;
  const swap = rot === 90 || rot === 270;
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const w = img.width * scale;
  const h = img.height * scale;
  const c = makeCanvas(swap ? h : w, swap ? w : h);
  const ctx = c.getContext("2d")!;
  ctx.translate(c.width / 2, c.height / 2);
  ctx.rotate((rot * Math.PI) / 180);
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  return c;
}

/**
 * Kullanıcının seçtiği alanı keser. Küçük yazılı tek sayfalık programlarda yalnızca gerekli kısım
 * okunur; kesilen parça sonraki adımda büyütüldüğü için yazılar okunur hale gelir.
 */
export async function cropImage(source: Blob, rotation: number, crop: CropRect) {
  const full = await rotatedCanvas(source, rotation);
  const x = Math.round(crop.x * full.width);
  const y = Math.round(crop.y * full.height);
  const w = Math.max(20, Math.round(crop.w * full.width));
  const h = Math.max(20, Math.round(crop.h * full.height));
  const out = makeCanvas(w, h);
  out.getContext("2d")!.drawImage(full, x, y, w, h, 0, 0, w, h);
  return out;
}
