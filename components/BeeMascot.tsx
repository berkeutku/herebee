export type BeeMood = "cool" | "happy" | "sleepy" | "party" | "worried";

type BeeMascotProps = {
  size?: number;
  className?: string;
  animated?: boolean;
  mood?: BeeMood;
  /** Yanındaki yazı zaten anlatıyorsa ekran okuyucuya okunmaz */
  decorative?: boolean;
};

const K = "#211D2B"; // çizgi
const Y = "#FFC943"; // gövde
const W = "#FFF7DD"; // kanat
const P = "#FF8FA3"; // dil / yanak

/** Alına itilmiş güneş gözlüğü (gözler açıkken). */
function GlassesUp() {
  return (
    <g>
      <path d="M58 70 L142 70" stroke={K} strokeWidth="5" strokeLinecap="round" />
      <path d="M62 70 H95 L93 79 Q92 85 85 85 H71 Q64 85 63 79 Z" fill={K} />
      <path d="M105 70 H138 L137 79 Q136 85 129 85 H115 Q108 85 107 79 Z" fill={K} />
    </g>
  );
}

/** Takılı güneş gözlüğü. */
function GlassesOn() {
  return (
    <g>
      <path d="M30 88 L170 88" stroke={K} strokeWidth="7" strokeLinecap="round" />
      <path d="M38 88 H91 Q94 88 93 92 L89 107 Q86 117 75 117 H57 Q45 117 42 106 Z" fill={K} />
      <path d="M109 88 H162 L158 106 Q155 117 143 117 H125 Q114 117 111 107 L107 92 Q106 88 109 88 Z" fill={K} />
      <path d="M49 95 L59 95" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M117 95 L127 95" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
    </g>
  );
}

function Face({ mood }: { mood: BeeMood }) {
  switch (mood) {
    case "happy":
      return (
        <g>
          <GlassesUp />
          <path d="M62 106 Q72 94 82 106" fill="none" stroke={K} strokeWidth="5.5" strokeLinecap="round" />
          <path d="M118 106 Q128 94 138 106" fill="none" stroke={K} strokeWidth="5.5" strokeLinecap="round" />
          <path d="M76 122 Q100 128 124 122 Q120 146 100 147 Q80 146 76 122 Z" fill={K} />
          <path d="M86 140 Q100 133 114 140 Q108 147 100 147 Q92 147 86 140 Z" fill={P} />
          <ellipse cx="50" cy="124" rx="8" ry="5" fill={P} opacity=".5" />
          <ellipse cx="150" cy="124" rx="8" ry="5" fill={P} opacity=".5" />
        </g>
      );
    case "sleepy":
      return (
        <g>
          <GlassesUp />
          <path d="M62 104 Q72 111 82 104" fill="none" stroke={K} strokeWidth="5" strokeLinecap="round" />
          <path d="M118 104 Q128 111 138 104" fill="none" stroke={K} strokeWidth="5" strokeLinecap="round" />
          <ellipse cx="100" cy="132" rx="7" ry="8" fill={K} />
          <path
            d="M150 44 h12 l-12 14 h12"
            fill="none"
            stroke={K}
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M170 26 h8 l-8 9 h8"
            fill="none"
            stroke={K}
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      );
    case "worried":
      return (
        <g>
          <GlassesUp />
          <path d="M60 94 L80 99" stroke={K} strokeWidth="4.5" strokeLinecap="round" />
          <path d="M140 94 L120 99" stroke={K} strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="71" cy="108" r="6" fill={K} />
          <circle cx="129" cy="108" r="6" fill={K} />
          <path
            d="M82 134 Q91 127 100 134 Q109 141 118 134"
            fill="none"
            stroke={K}
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path d="M158 92 Q164 102 158 106 Q152 102 158 92 Z" fill="#9FC7FF" stroke={K} strokeWidth="2.5" />
        </g>
      );
    case "party":
      return (
        <g>
          <GlassesOn />
          <path d="M74 122 Q100 128 126 120 Q124 152 100 153 Q78 152 74 122 Z" fill={K} />
          <path d="M84 143 Q100 135 116 143 Q110 153 100 153 Q90 153 84 143 Z" fill={P} />
          <path
            d="M22 40 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3 z"
            fill={Y}
            stroke={K}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path
            d="M176 60 l2.5 6 6 2.5 -6 2.5 -2.5 6 -2.5 -6 -6 -2.5 6 -2.5 z"
            fill="#B69FF0"
            stroke={K}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="36" cy="70" r="3.5" fill="#B69FF0" />
          <circle cx="168" cy="34" r="3.5" fill={Y} stroke={K} strokeWidth="2" />
        </g>
      );
    default:
      return (
        <g>
          <GlassesOn />
          <ellipse cx="46" cy="134" rx="8" ry="5" fill={P} opacity=".45" />
          <ellipse cx="154" cy="134" rx="8" ry="5" fill={P} opacity=".45" />
          <path d="M78 123 Q100 127 124 121 Q121 145 101 147 Q82 146 78 123 Z" fill={K} />
          <path d="M94 140 Q107 133 120 140 Q115 147 104 147 Q97 147 94 140 Z" fill={P} />
          <path d="M73 122 Q100 128 129 119" fill="none" stroke={K} strokeWidth="4.5" strokeLinecap="round" />
        </g>
      );
  }
}

function Arms({ mood }: { mood: BeeMood }) {
  if (mood === "party") {
    // iki kol havada
    return (
      <g>
        <path d="M40 104 Q22 86 26 66" fill="none" stroke={K} strokeWidth="7" strokeLinecap="round" />
        <path d="M160 104 Q178 86 174 66" fill="none" stroke={K} strokeWidth="7" strokeLinecap="round" />
        <circle cx="26" cy="62" r="7" fill={Y} stroke={K} strokeWidth="4" />
        <circle cx="174" cy="62" r="7" fill={Y} stroke={K} strokeWidth="4" />
      </g>
    );
  }
  if (mood === "sleepy" || mood === "worried") {
    // kollar aşağıda
    return (
      <g>
        <path d="M36 124 Q24 138 28 152" fill="none" stroke={K} strokeWidth="7" strokeLinecap="round" />
        <path d="M164 124 Q176 138 172 152" fill="none" stroke={K} strokeWidth="7" strokeLinecap="round" />
      </g>
    );
  }
  // selam veren kol + belde kol
  return (
    <g>
      <path d="M36 118 Q18 108 16 90" fill="none" stroke={K} strokeWidth="7" strokeLinecap="round" />
      <circle cx="16" cy="86" r="7" fill={Y} stroke={K} strokeWidth="4" />
      <path d="M164 118 Q182 126 176 142" fill="none" stroke={K} strokeWidth="7" strokeLinecap="round" />
    </g>
  );
}

/**
 * HEREBEE maskotu: tombul, sarı-siyah, kendine fazla güvenen arı.
 * Ruh halleri: cool (varsayılan), happy, sleepy, party, worried.
 */
export default function BeeMascot({
  size = 160,
  className = "",
  animated = true,
  mood = "cool",
  decorative = false,
}: BeeMascotProps) {
  const wing = animated ? "animate-wing" : undefined;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      {...(decorative ? { "aria-hidden": true } : { role: "img", "aria-label": "HEREBEE arı maskotu" })}
      className={`${animated ? "animate-bee-float" : ""} ${className}`}
    >
      <defs>
        <clipPath id="hb-body">
          <ellipse cx="100" cy="116" rx="68" ry="60" />
        </clipPath>
      </defs>
      <g fill={W} stroke={K} strokeWidth="5" strokeLinejoin="round">
        <path className={wing} d="M70 70 C54 38 22 30 16 52 C11 72 40 84 64 84 Z" />
        <path className={wing} d="M130 70 C146 38 178 30 184 52 C189 72 160 84 136 84 Z" />
      </g>
      <path d="M84 62 Q78 36 60 28" fill="none" stroke={K} strokeWidth="5" strokeLinecap="round" />
      <path d="M116 62 Q122 36 140 28" fill="none" stroke={K} strokeWidth="5" strokeLinecap="round" />
      <circle cx="58" cy="27" r="8" fill={K} />
      <circle cx="142" cy="27" r="8" fill={K} />
      <ellipse cx="80" cy="178" rx="13" ry="8" fill={K} />
      <ellipse cx="120" cy="178" rx="13" ry="8" fill={K} />
      <Arms mood={mood} />
      <ellipse cx="100" cy="116" rx="68" ry="60" fill={Y} />
      <g clipPath="url(#hb-body)" fill={K}>
        <path d="M20 162 Q100 148 180 162 L180 173 Q100 159 20 173 Z" />
        <path d="M20 182 Q100 168 180 182 L180 200 L20 200 Z" />
      </g>
      <ellipse cx="100" cy="116" rx="68" ry="60" fill="none" stroke={K} strokeWidth="6" />
      <Face mood={mood} />
    </svg>
  );
}
