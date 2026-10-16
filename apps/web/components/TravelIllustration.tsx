/**
 * TravelIllustration – original SVG illustration for Holidayku hero section.
 * Style: flat vector / modern minimalist.
 * Palette: orange (#F97316), soft orange (#FFF7ED), neutrals, white.
 * Created specifically for this project — no external attribution required.
 */
export default function TravelIllustration({
  className = "",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 480 400"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      role="img"
    >
      {/* ── Background circle ── */}
      <circle cx="240" cy="200" r="180" fill="#FFF7ED" />

      {/* ── Globe ── */}
      <circle cx="240" cy="200" r="100" fill="#FED7AA" stroke="#F97316" strokeWidth="2.5" />
      {/* Latitude lines */}
      <ellipse cx="240" cy="200" rx="100" ry="36" fill="none" stroke="#F97316" strokeWidth="1.5" strokeDasharray="4 3" />
      <line x1="140" y1="200" x2="340" y2="200" stroke="#F97316" strokeWidth="1.5" strokeDasharray="4 3" />
      {/* Longitude lines */}
      <ellipse cx="240" cy="200" rx="40" ry="100" fill="none" stroke="#F97316" strokeWidth="1.5" strokeDasharray="4 3" />
      <ellipse cx="240" cy="200" rx="72" ry="100" fill="none" stroke="#F97316" strokeWidth="1" strokeDasharray="3 4" />
      {/* Globe border */}
      <circle cx="240" cy="200" r="100" fill="none" stroke="#EA580C" strokeWidth="2.5" />

      {/* ── Plane ── */}
      {/* Body */}
      <path
        d="M120 130 L280 110 C296 108 308 118 306 132 C304 146 290 152 274 154 L200 162 L180 190 L164 192 L172 158 L132 165 L120 180 L108 182 L112 155 C112 155 108 148 108 140 C108 132 114 130 120 130Z"
        fill="white"
        stroke="#F97316"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {/* Wing */}
      <path
        d="M190 140 L220 108 L246 106 L220 142Z"
        fill="#FED7AA"
        stroke="#F97316"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Engine */}
      <rect x="215" y="148" width="36" height="14" rx="7" fill="#F97316" />
      {/* Windows */}
      <circle cx="185" cy="137" r="5" fill="#FFF7ED" stroke="#F97316" strokeWidth="1.5" />
      <circle cx="205" cy="135" r="5" fill="#FFF7ED" stroke="#F97316" strokeWidth="1.5" />
      <circle cx="225" cy="133" r="5" fill="#FFF7ED" stroke="#F97316" strokeWidth="1.5" />
      {/* Tail */}
      <path d="M120 130 L108 100 L130 104 L136 126Z" fill="#F97316" strokeLinejoin="round" />

      {/* ── Suitcase (large, center-bottom) ── */}
      <rect x="185" y="268" width="110" height="88" rx="12" fill="white" stroke="#F97316" strokeWidth="2.5" />
      {/* Handle */}
      <path d="M215 268 L215 254 Q240 244 265 254 L265 268" stroke="#F97316" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      {/* Center stripe */}
      <line x1="240" y1="268" x2="240" y2="356" stroke="#FED7AA" strokeWidth="10" />
      {/* Horizontal strap */}
      <rect x="185" y="296" width="110" height="10" rx="3" fill="#FED7AA" stroke="#F97316" strokeWidth="1" />
      {/* Wheels */}
      <circle cx="205" cy="358" r="7" fill="#F97316" />
      <circle cx="275" cy="358" r="7" fill="#F97316" />
      {/* Lock */}
      <rect x="228" y="301" width="24" height="16" rx="4" fill="white" stroke="#F97316" strokeWidth="2" />
      <path d="M233 301 L233 298 Q240 293 247 298 L247 301" stroke="#F97316" strokeWidth="2" fill="none" strokeLinecap="round" />

      {/* ── Small suitcase (left) ── */}
      <rect x="112" y="296" width="68" height="56" rx="9" fill="white" stroke="#EA580C" strokeWidth="2" />
      <path d="M129 296 L129 286 Q146 279 163 286 L163 296" stroke="#EA580C" strokeWidth="2" strokeLinecap="round" fill="none" />
      <rect x="112" y="316" width="68" height="8" rx="2" fill="#FED7AA" />
      <circle cx="125" cy="354" r="5" fill="#EA580C" />
      <circle cx="167" cy="354" r="5" fill="#EA580C" />

      {/* ── Location pin ── */}
      <path
        d="M348 100 C348 82 362 68 380 68 C398 68 412 82 412 100 C412 124 380 148 380 148 C380 148 348 124 348 100Z"
        fill="#F97316"
        stroke="#EA580C"
        strokeWidth="2"
      />
      <circle cx="380" cy="100" r="12" fill="white" />

      {/* ── Stars / sparkles ── */}
      <g fill="#F97316" opacity="0.7">
        <circle cx="148" cy="108" r="4" />
        <circle cx="362" cy="258" r="3" />
        <circle cx="104" cy="240" r="3" />
        <circle cx="400" cy="180" r="4" />
        <circle cx="310" cy="72" r="3" />
      </g>

      {/* ── Dotted travel path ── */}
      <path
        d="M200 162 Q260 140 340 160 Q380 170 380 148"
        stroke="#EA580C"
        strokeWidth="1.5"
        strokeDasharray="5 4"
        fill="none"
        opacity="0.5"
      />

      {/* ── Map / document card ── */}
      <rect x="330" y="265" width="90" height="72" rx="10" fill="white" stroke="#F97316" strokeWidth="2" />
      <line x1="344" y1="283" x2="406" y2="283" stroke="#FED7AA" strokeWidth="3" strokeLinecap="round" />
      <line x1="344" y1="295" x2="400" y2="295" stroke="#FED7AA" strokeWidth="3" strokeLinecap="round" />
      <line x1="344" y1="307" x2="390" y2="307" stroke="#FED7AA" strokeWidth="3" strokeLinecap="round" />
      {/* Check mark on card */}
      <circle cx="390" cy="304" r="10" fill="#F97316" />
      <path d="M385 304 L388 307 L395 300" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
