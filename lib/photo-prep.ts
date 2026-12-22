/**
 * Kampüs fotoğrafını telefonda hazırlar: döndürmeyi düzeltir, küçültür ve yeniden kodlar.
 * Yeniden çizildiği için fotoğrafın içindeki konum, cihaz ve tarih bilgileri (EXIF) atılır.
 * Dosya sunucuya ancak kullanıcı "Paylaş"a basınca, bu küçültülmüş haliyle gider.
 */

export type PreparedPhoto = { full: Blob; thumb: Blob; w: number; h: number; type: "image/webp" | "image/jpeg" };

const FULL_MAX = 1280;
const THUMB_MAX = 640;
const FULL_LIMIT = 650 * 1024;
const THUMB_LIMIT = 190 * 1024;

function loadImage(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Bu fotoğraf açılamadı. Başka bir fotoğraf seç."));
    };
    img.src = url;
  });
}

function encode(img: HTMLImageElement, max: number, type: string, quality: number) {
  const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Fotoğraf hazırlanamadı.");
  ctx.fillStyle = "#ffffff"; // saydam PNG'ler siyah görünmesin
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  return new Promise<{ blob: Blob; w: number; h: number }>((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve({ blob: b, w, h }) : reject(new Error("Fotoğraf hazırlanamadı."))),
      type,
      quality,
    ),
  );
}

export async function preparePhoto(file: File): Promise<PreparedPhoto> {
  if (!file.type.startsWith("image/")) throw new Error("Sadece fotoğraf seçebilirsin.");
  if (file.size > 25 * 1024 * 1024) throw new Error("Fotoğraf çok büyük (25 MB üstü).");
  const img = await loadImage(file);
  // WebP daha küçük; desteklemeyen eski tarayıcılarda JPEG
  let type: "image/webp" | "image/jpeg" = "image/webp";
  let full = await encode(img, FULL_MAX, type, 0.8);
  if (full.blob.type !== "image/webp") {
    type = "image/jpeg";
    full = await encode(img, FULL_MAX, type, 0.8);
  }
  for (const [max, q] of [
    [1080, 0.7],
    [960, 0.6],
  ] as const) {
    if (full.blob.size <= FULL_LIMIT) break;
    full = await encode(img, max, type, q);
  }
  let thumb = await encode(img, THUMB_MAX, type, 0.7);
  if (thumb.blob.size > THUMB_LIMIT) thumb = await encode(img, 480, type, 0.6);
  if (full.blob.size > FULL_LIMIT || thumb.blob.size > THUMB_LIMIT) throw new Error("Bu fotoğraf küçültülemedi.");
  return { full: full.blob, thumb: thumb.blob, w: full.w, h: full.h, type };
}
