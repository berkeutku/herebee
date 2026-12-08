type BeeMascotProps = {
  size?: number;
  className?: string;
  animated?: boolean;
};

/** HEREBEE'nin arı maskotu (özgün SVG çizim). */
export default function BeeMascot({
  size = 160,
  className = "",
  animated = true,
}: BeeMascotProps) {
  const wing = animated ? "animate-wing" : "";
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      role="img"
      aria-label="HEREBEE arı maskotu"
      className={`${animated ? "animate-bee-float" : ""} ${className}`}
    >
      {/* Kanatlar */}
      <ellipse className={wing} cx="78" cy="62" rx="26" ry="34" fill="#EDE9FE" stroke="#7C3AED" strokeWidth="4" transform="rotate(-20 78 62)" />
      <ellipse className={wing} cx="122" cy="62" rx="26" ry="34" fill="#EDE9FE" stroke="#7C3AED" strokeWidth="4" transform="rotate(20 122 62)" />

      {/* Gövde */}
      <ellipse cx="100" cy="118" rx="58" ry="52" fill="#FBC02D" stroke="#1E1B2E" strokeWidth="5" />
      {/* Çizgiler (yüzün altında) */}
      <path d="M50 146 Q100 136 150 146" fill="none" stroke="#1E1B2E" strokeWidth="10" strokeLinecap="round" />
      <path d="M66 164 Q100 157 134 164" fill="none" stroke="#1E1B2E" strokeWidth="9" strokeLinecap="round" />

      {/* Gözler */}
      <circle cx="80" cy="108" r="11" fill="#fff" stroke="#1E1B2E" strokeWidth="4" />
      <circle cx="120" cy="108" r="11" fill="#fff" stroke="#1E1B2E" strokeWidth="4" />
      <circle cx="82" cy="109" r="5" fill="#1E1B2E" />
      <circle cx="122" cy="109" r="5" fill="#1E1B2E" />

      {/* Yanaklar */}
      <circle cx="68" cy="122" r="6" fill="#F472B6" opacity="0.55" />
      <circle cx="132" cy="122" r="6" fill="#F472B6" opacity="0.55" />

      {/* Gülümseme */}
      <path d="M90 122 Q100 132 110 122" fill="none" stroke="#1E1B2E" strokeWidth="4" strokeLinecap="round" />

      {/* Antenler */}
      <path d="M86 70 Q80 46 66 40" fill="none" stroke="#1E1B2E" strokeWidth="4" strokeLinecap="round" />
      <path d="M114 70 Q120 46 134 40" fill="none" stroke="#1E1B2E" strokeWidth="4" strokeLinecap="round" />
      <circle cx="64" cy="39" r="6" fill="#7C3AED" />
      <circle cx="136" cy="39" r="6" fill="#7C3AED" />

      {/* Mezuniyet şapkası */}
      <path d="M70 72 L100 60 L130 72 L100 84 Z" fill="#7C3AED" stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
      <path d="M130 72 L130 86" stroke="#FBC02D" strokeWidth="3" strokeLinecap="round" />
      <circle cx="130" cy="88" r="3.5" fill="#FBC02D" />
    </svg>
  );
}
