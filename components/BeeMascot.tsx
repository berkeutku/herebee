type BeeMascotProps = {
  size?: number;
  className?: string;
  animated?: boolean;
}

/**
 * HEREBEE maskotu: güneş gözlüklü, tombul ve biraz fazla özgüvenli arı. 😎
 * Özgün SVG çizim; tüm boyutlarda net görünür.
 */
export default function BeeMascot({ size = 160, className = "", animated = true }: BeeMascotProps) {
  const wing = animated ? "animate-wing" : undefined;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      role="img"
      aria-label="HEREBEE arı maskotu"
      className={`${animated ? "animate-bee-float" : ""} ${className}`}
    >
      <defs>
      <clipPath id="hb-body"><ellipse cx="100" cy="116" rx="68" ry="60"/></clipPath>
      <clipPath id="hb-mouth"><path d="M78 123 Q100 127 124 121 Q121 145 101 147 Q82 146 78 123 Z"/></clipPath>
      </defs>
      {/* kanatlar */}
      <g fill="#FFF6D6" stroke="#17131F" strokeWidth="5" strokeLinejoin="round">
      <path className={wing} d="M70 70 C54 38 22 30 16 52 C11 72 40 84 64 84 Z"/>
      <path className={wing} d="M130 70 C146 38 178 30 184 52 C189 72 160 84 136 84 Z"/>
      </g>
      {/* antenler */}
      <path d="M84 62 Q78 36 60 28" fill="none" stroke="#17131F" strokeWidth="5" strokeLinecap="round"/>
      <path d="M116 62 Q122 36 140 28" fill="none" stroke="#17131F" strokeWidth="5" strokeLinecap="round"/>
      <circle cx="58" cy="27" r="8" fill="#17131F"/>
      <circle cx="142" cy="27" r="8" fill="#17131F"/>
      {/* ayaklar */}
      <ellipse cx="80" cy="178" rx="13" ry="8" fill="#17131F"/>
      <ellipse cx="120" cy="178" rx="13" ry="8" fill="#17131F"/>
      {/* kollar: sol el selam veriyor, sağ el belde */}
      <path d="M36 118 Q18 108 16 90" fill="none" stroke="#17131F" strokeWidth="7" strokeLinecap="round"/>
      <circle cx="16" cy="86" r="7" fill="#FFD54A" stroke="#17131F" strokeWidth="4"/>
      <path d="M164 118 Q182 126 176 142" fill="none" stroke="#17131F" strokeWidth="7" strokeLinecap="round"/>
      {/* tombul gövde */}
      <ellipse cx="100" cy="116" rx="68" ry="60" fill="#FFD54A"/>
      <g clipPath="url(#hb-body)" fill="#17131F">
      <path d="M20 162 Q100 148 180 162 L180 173 Q100 159 20 173 Z"/>
      <path d="M20 182 Q100 168 180 182 L180 200 L20 200 Z"/>
      </g>
      <ellipse cx="96" cy="78" rx="30" ry="10" fill="#FFFFFF" opacity=".35"/>
      <ellipse cx="100" cy="116" rx="68" ry="60" fill="none" stroke="#17131F" strokeWidth="6"/>
      {/* güneş gözlüğü */}
      <path d="M30 88 L170 88" stroke="#17131F" strokeWidth="7" strokeLinecap="round"/>
      <path d="M38 88 H91 Q94 88 93 92 L89 107 Q86 117 75 117 H57 Q45 117 42 106 Z" fill="#17131F"/>
      <path d="M109 88 H162 L158 106 Q155 117 143 117 H125 Q114 117 111 107 L107 92 Q106 88 109 88 Z" fill="#17131F"/>
      <path d="M48 95 L58 95" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round"/>
      <path d="M116 95 L126 95" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round"/>
      <circle cx="64" cy="95" r="2" fill="#FFFFFF"/>
      <circle cx="132" cy="95" r="2" fill="#FFFFFF"/>
      {/* yanak */}
      <ellipse cx="46" cy="134" rx="8" ry="5" fill="#FF7A93" opacity=".45"/>
      <ellipse cx="154" cy="134" rx="8" ry="5" fill="#FF7A93" opacity=".45"/>
      {/* sırıtma + dil */}
      <path d="M78 123 Q100 127 124 121 Q121 145 101 147 Q82 146 78 123 Z" fill="#17131F"/>
      <g clipPath="url(#hb-mouth)"><ellipse cx="107" cy="147" rx="13" ry="11" fill="#FF7A93"/></g>
      <path d="M73 122 Q100 128 129 119" fill="none" stroke="#17131F" strokeWidth="4.5" strokeLinecap="round"/>
    </svg>
  );
}
