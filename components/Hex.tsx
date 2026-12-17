// Petek hücresi: HEREBEE'nin ölçü birimi. Bir ders saati ya da bir devamsızlık hakkı = bir hücre.
// Renk tek başına anlam taşımaz: her hücrenin bir adı (title) vardır, yanında yazıyla açıklaması bulunur.

export type HexState =
  | "attended" // gittin: bal dolu
  | "missed" // gitmedin: kırmızı, çarpı
  | "cancelled" // ders yapılmadı: taralı gri
  | "open" // cevap bekliyor: kesik çizgili bal
  | "upcoming" // henüz başlamadı: boş
  | "left" // kalan devamsızlık hakkı: bal dolu
  | "used" // kullanılmış hak: soluk leylak
  | "over"; // sınır aşıldı: kırmızı

const LABEL: Record<HexState, string> = {
  attended: "Gittin",
  missed: "Gitmedin",
  cancelled: "Ders yapılmadı",
  open: "Cevap bekliyor",
  upcoming: "Henüz başlamadı",
  left: "Kalan hak",
  used: "Kullanılan hak",
  over: "Sınır aşıldı",
};

// Sivri tepeli altıgen, 24x27 kutuda
const PATH = "M12 1.5 L22.5 7.5 V19.5 L12 25.5 L1.5 19.5 V7.5 Z";

export function Hex({
  state,
  size = 18,
  title,
  className = "",
}: {
  state: HexState;
  size?: number;
  title?: string;
  className?: string;
}) {
  const h = Math.round(size * 1.125);
  const fill =
    state === "attended" || state === "left"
      ? "var(--color-honey-400)"
      : state === "missed" || state === "over"
        ? "var(--color-miss)"
        : state === "used"
          ? "var(--hex-used)"
          : state === "cancelled"
            ? "url(#hb-hatch)"
            : state === "open"
              ? "transparent"
              : "var(--color-surface-2)";
  const stroke = state === "open" ? "var(--color-honey-500)" : "none";
  return (
    <svg
      width={size}
      height={h}
      viewBox="0 0 24 27"
      role="img"
      aria-label={title ?? LABEL[state]}
      className={`shrink-0 ${className}`}
    >
      <title>{title ?? LABEL[state]}</title>
      <path
        d={PATH}
        fill={fill}
        stroke={stroke}
        strokeWidth={state === "open" ? 2.2 : 2}
        strokeDasharray={state === "open" ? "3.2 2.4" : undefined}
        strokeLinejoin="round"
      />
      {(state === "missed" || state === "over") && (
        <path d="M8.5 10 L15.5 17 M15.5 10 L8.5 17" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
      )}
    </svg>
  );
}

/** Bir kez sayfaya konan tarama deseni (ders yapılmadı hücreleri için). */
export function HexDefs() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
      <defs>
        <pattern id="hb-hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="5" height="5" fill="var(--color-surface-2)" />
          <line x1="0" y1="0" x2="0" y2="5" stroke="var(--color-line-strong)" strokeWidth="2.4" />
        </pattern>
      </defs>
    </svg>
  );
}

/**
 * Devamsızlık peteği: sınır kadar hücre. Kullanılanlar soluk leylak, kalanlar bal; sınırı aşan her ders kırmızı hücre.
 * Sınır çok büyükse (12+) hücre yerine sayı gösterilir.
 */
export function AbsenceHoney({ used, limit, size = 16 }: { used: number; limit: number; size?: number }) {
  if (limit <= 0 || limit > 12) return null;
  const cells: HexState[] = [];
  for (let i = 0; i < limit; i++) cells.push(i < used ? "used" : "left");
  for (let i = limit; i < used && i < limit + 4; i++) cells.push("over");
  return (
    <span
      className="flex flex-wrap items-center gap-[3px]"
      aria-label={`${limit} haktan ${Math.min(used, limit)} kullanıldı`}
    >
      {cells.map((s, i) => (
        <Hex key={i} state={s} size={size} />
      ))}
    </span>
  );
}

/** Altıgen avatar (baş harf) */
export function HexAvatar({ initial, size }: { initial: string; size: number }) {
  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 24 27" width={size} height={size} className="absolute inset-0" aria-hidden="true">
        <path
          d="M12 1.5 L22.5 7.5 V19.5 L12 25.5 L1.5 19.5 V7.5 Z"
          fill="var(--color-bee-600)"
          stroke="var(--color-bee-600)"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
      <span className="relative font-display font-extrabold text-white" style={{ fontSize: Math.round(size * 0.38) }}>
        {initial}
      </span>
    </span>
  );
}
