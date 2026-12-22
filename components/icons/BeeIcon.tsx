/**
 * HEREBEE'nin çizgi arı simgesi (lucide simgeleriyle aynı 24'lük ızgara ve çizgi kalınlığı).
 * `filled` açıkken gövde bal sarısı, kanatlar açık renk dolar: seçili sekme için.
 */
export default function BeeIcon({
  size = 24,
  strokeWidth = 2,
  filled = false,
  className = "",
}: {
  size?: number;
  strokeWidth?: number;
  filled?: boolean;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M10.6 9.9C9.3 6.2 11.6 3.9 13.3 5c1.5 1 1 3.4-1.2 5" fill={filled ? "#F4F0FF" : "none"} />
      <path d="M14 10.2c.6-3.5 3.6-4.8 4.7-3.3 1 1.4-.4 3.1-2.9 3.9" fill={filled ? "#F4F0FF" : "none"} />
      <ellipse cx="11.6" cy="14.8" rx="7.4" ry="4.9" fill={filled ? "#FFC943" : "none"} />
      <path d="M10.4 10q-1.3 4.8 0 9.6" />
      <path d="M14.4 10.3q-1.1 4.5 0 9" />
      <path d="M19 14.8h2.6" />
      <path d="M6 10.6C5.3 8.6 4.1 7.8 2.8 8" />
      <circle cx="6.6" cy="14" r=".6" fill="currentColor" />
    </svg>
  );
}
