import Link from "next/link";

/** Uygulama ikonu: sarı zemin üzerinde gözlüklü arı (sade, küçük boyutta okunur). */
export function LogoMark({ size = 32, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" aria-hidden="true" className={className}>
      <defs>
        <clipPath id="hb-mark-body">
          <ellipse cx="256" cy="300" rx="176" ry="156" />
        </clipPath>
      </defs>
      <rect width="512" height="512" rx="112" fill="#FFC943" />
      <g fill="#FFF7DD" stroke="#211D2B" strokeWidth="22" strokeLinejoin="round">
        <path d="M170 190 C128 104 46 84 36 142 C28 192 98 222 158 224 Z" />
        <path d="M342 190 C384 104 466 84 476 142 C484 192 414 222 354 224 Z" />
      </g>
      <path d="M214 160 Q204 104 166 82" fill="none" stroke="#211D2B" strokeWidth="24" strokeLinecap="round" />
      <path d="M298 160 Q308 104 346 82" fill="none" stroke="#211D2B" strokeWidth="24" strokeLinecap="round" />
      <circle cx="160" cy="78" r="28" fill="#211D2B" />
      <circle cx="352" cy="78" r="28" fill="#211D2B" />
      <ellipse cx="256" cy="300" rx="176" ry="156" fill="#FFC943" />
      <g clipPath="url(#hb-mark-body)" fill="#211D2B">
        <path d="M60 404 Q256 368 452 404 L452 440 Q256 404 60 440 Z" />
        <path d="M60 470 Q256 434 452 470 L452 520 L60 520 Z" />
      </g>
      <ellipse cx="256" cy="300" rx="176" ry="156" fill="none" stroke="#211D2B" strokeWidth="26" />
      <path d="M92 214 H420" stroke="#211D2B" strokeWidth="28" strokeLinecap="round" />
      <path d="M106 214 H242 L232 276 Q226 304 196 304 H146 Q116 304 110 274 Z" fill="#211D2B" />
      <path d="M270 214 H406 L402 274 Q396 304 366 304 H316 Q286 304 280 276 Z" fill="#211D2B" />
      <path d="M182 336 Q256 346 330 330 Q322 400 258 404 Q196 402 182 336 Z" fill="#211D2B" />
    </svg>
  );
}

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`font-display text-[17px] font-extrabold tracking-[0.02em] ${className || "text-ink"}`}>
      HEREBEE
    </span>
  );
}

export default function Logo({ href = "/", size = 32, light = false }: { href?: string; size?: number; light?: boolean }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5" aria-label="HEREBEE ana sayfa">
      <LogoMark size={size} />
      <Wordmark className={light ? "text-white" : ""} />
    </Link>
  );
}
