export default function Bee({ size = 160 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      role="img"
      aria-label="HEREBEE arı maskotu"
    >
      <defs>
        <clipPath id="beeBody">
          <ellipse cx="100" cy="120" rx="58" ry="48" />
        </clipPath>
      </defs>

      {/* Kanatlar */}
      <ellipse cx="62" cy="68" rx="26" ry="40" fill="#DDD6FE" transform="rotate(-25 62 68)" />
      <ellipse cx="138" cy="68" rx="26" ry="40" fill="#DDD6FE" transform="rotate(25 138 68)" />

      {/* Antenler */}
      <path d="M86 76 Q78 54 68 44" stroke="#1E1B4B" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M114 76 Q122 54 132 44" stroke="#1E1B4B" strokeWidth="5" fill="none" strokeLinecap="round" />
      <circle cx="68" cy="43" r="7" fill="#7C3AED" />
      <circle cx="132" cy="43" r="7" fill="#7C3AED" />

      {/* Gövde */}
      <ellipse cx="100" cy="120" rx="58" ry="48" fill="#FBC02D" />
      <g clipPath="url(#beeBody)">
        <rect x="30" y="132" width="140" height="13" fill="#1E1B4B" />
        <rect x="30" y="154" width="140" height="13" fill="#1E1B4B" />
      </g>

      {/* Yüz */}
      <circle cx="80" cy="106" r="11" fill="#FFFFFF" />
      <circle cx="120" cy="106" r="11" fill="#FFFFFF" />
      <circle cx="82" cy="108" r="5.5" fill="#1E1B4B" />
      <circle cx="122" cy="108" r="5.5" fill="#1E1B4B" />
      <circle cx="84" cy="106" r="1.8" fill="#FFFFFF" />
      <circle cx="124" cy="106" r="1.8" fill="#FFFFFF" />
      <circle cx="66" cy="122" r="6" fill="#F9A8D4" opacity="0.7" />
      <circle cx="134" cy="122" r="6" fill="#F9A8D4" opacity="0.7" />
      <path d="M90 124 Q100 134 110 124" stroke="#1E1B4B" strokeWidth="4" fill="none" strokeLinecap="round" />
    </svg>
  );
}