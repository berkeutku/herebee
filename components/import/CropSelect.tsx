"use client";

import { useEffect, useRef, useState } from "react";
import type { CropRect } from "@/lib/import/image";

/**
 * Görselde parmakla / fareyle alan seçme. Seçim, görüntünün oranları (0-1) olarak döner.
 * Görüntü kullanıcının döndürdüğü yönde gösterilir; seçim de o yöne göredir.
 */
export default function CropSelect({
  file,
  rotation,
  value,
  onChange,
}: {
  file: File;
  rotation: number;
  value: CropRect | null;
  onChange: (r: CropRect | null) => void;
}) {
  const [src, setSrc] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      const { rotatedCanvas } = await import("@/lib/import/image");
      const c = await rotatedCanvas(file, rotation, 1600);
      if (alive) setSrc(c.toDataURL("image/jpeg", 0.85));
    })();
    return () => {
      alive = false;
    };
  }, [file, rotation]);

  const at = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)),
      y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)),
    };
  };

  return (
    <div className="w-full">
      <div
        ref={box}
        className="relative mx-auto w-fit max-w-full cursor-crosshair touch-none select-none overflow-hidden"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          start.current = at(e);
          onChange({ ...start.current, w: 0, h: 0 });
        }}
        onPointerMove={(e) => {
          if (!start.current) return;
          const p = at(e);
          const s = start.current;
          onChange({ x: Math.min(s.x, p.x), y: Math.min(s.y, p.y), w: Math.abs(p.x - s.x), h: Math.abs(p.y - s.y) });
        }}
        onPointerUp={() => {
          start.current = null;
          // Çok küçük seçim (yanlışlıkla dokunma) seçim sayılmaz
          if (value && (value.w < 0.05 || value.h < 0.05)) onChange(null);
        }}
      >
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="Alan seçilecek görsel" draggable={false} className="block max-h-[75vh] max-w-full rounded-lg border border-line" />
        ) : (
          <div className="h-60 w-72 animate-pulse rounded-lg bg-tint/[0.06]" />
        )}
        {value && value.w > 0 && value.h > 0 && (
          <div
            className="pointer-events-none absolute rounded-sm border-2 border-honey-400"
            style={{
              left: `${value.x * 100}%`,
              top: `${value.y * 100}%`,
              width: `${value.w * 100}%`,
              height: `${value.h * 100}%`,
              boxShadow: "0 0 0 9999px rgb(20 18 26 / 0.55)",
            }}
          />
        )}
      </div>
    </div>
  );
}
