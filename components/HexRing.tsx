import BeeMascot, { type BeeMood } from "./BeeMascot";

const HEX = "M125 14 L221 69.5 V180.5 L125 236 L29 180.5 V69.5 Z";

/**
 * HEREBEE'nin imzası: arının etrafındaki altıgen halka.
 * Bal rengi kısım katılım oranını gösterir (rate yoksa halka boş kalır).
 */
export default function HexRing({
  rate,
  mood = "cool",
  size = 220,
  label,
}: {
  /** 0-100 arası; null: henüz kayıt yok */
  rate: number | null;
  mood?: BeeMood;
  size?: number;
  label?: string;
}) {
  const fill = rate == null ? 0 : Math.max(0, Math.min(100, rate));
  return (
    <div className="relative" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg viewBox="0 0 250 250" className="absolute inset-0 size-full overflow-visible" aria-hidden="true">
        <defs>
          <linearGradient id="hb-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#FFE38A" />
            <stop offset="1" stopColor="#FFB21F" />
          </linearGradient>
          <filter id="hb-ring-glow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="7" />
          </filter>
        </defs>
        <path
          d={HEX}
          fill="rgb(255 255 255 / 0.06)"
          stroke="rgb(255 255 255 / 0.16)"
          strokeWidth="14"
          strokeLinejoin="round"
        />
        {fill > 0 && (
          <>
            <path
              d={HEX}
              fill="none"
              stroke="#FFC943"
              strokeOpacity="0.55"
              strokeWidth="14"
              strokeLinejoin="round"
              pathLength={100}
              strokeDasharray={`${fill} 100`}
              filter="url(#hb-ring-glow)"
            />
            <path
              d={HEX}
              fill="none"
              stroke="url(#hb-ring)"
              strokeWidth="14"
              strokeLinejoin="round"
              strokeLinecap="round"
              pathLength={100}
              strokeDasharray={`${fill} 100`}
              className="hex-ring-draw"
            />
          </>
        )}
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        <BeeMascot
          mood={mood}
          size={Math.round(size * 0.54)}
          animated
          className="-mt-[6%] drop-shadow-[0_14px_20px_rgb(20_8_60_/_0.35)]"
        />
      </div>
    </div>
  );
}
