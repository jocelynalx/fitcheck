/* Flat editorial garment illustrations in the FitCheck palette. Each is
   centred in its viewBox so the scroll story can scale and rotate them
   around their visual middle. */

type SvgProps = { className?: string };

const INK = "#1b1a17";
const IVORY = "#faf8f3";
const CLAY = "#a85c3e";
const CLAY_DARK = "#8f4a30";
const CAMEL = "#c98d6b";
const CAMEL_DARK = "#b07a55";
const SOFT = "#f1e4dc";
const DENIM = "#5b6472";
const DENIM_LIGHT = "#6d7a86";

export function Tee({ className }: SvgProps) {
  return (
    <svg viewBox="0 0 120 110" fill="none" className={className} aria-hidden>
      <path
        d="M38 32C44 26 50 23 60 23c10 0 16 3 22 9l20 12-8 18-10-6v44H36V56l-10 6-8-18 20-12Z"
        fill={INK}
      />
      <path
        d="M50 26q10 10 20 0"
        stroke={IVORY}
        strokeOpacity="0.55"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M40 92h40"
        stroke={IVORY}
        strokeOpacity="0.25"
        strokeWidth="2"
        strokeDasharray="4 5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Jeans({ className }: SvgProps) {
  return (
    <svg viewBox="0 0 90 130" fill="none" className={className} aria-hidden>
      <path
        d="M20 8h50v14l2 100H50l-5-68-5 68H18L20 22V8Z"
        fill={DENIM}
      />
      <path d="M20 8h50v12H20Z" fill={DENIM_LIGHT} />
      <path
        d="M45 22v18"
        stroke={DENIM_LIGHT}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M24 26c6 4 12 4 16 0M50 26c4 4 10 4 16 0"
        stroke="#c9a26b"
        strokeOpacity="0.8"
        strokeWidth="1.8"
        strokeDasharray="3 4"
        strokeLinecap="round"
      />
      <circle cx="62" cy="14" r="2.4" fill="#c9a26b" />
    </svg>
  );
}

export function Coat({ className }: SvgProps) {
  return (
    <svg viewBox="0 0 130 150" fill="none" className={className} aria-hidden>
      <path
        d="M65 12 46 19c-10 3-14 10-15 19l-5 100h32l4-86 3-8 3 8 4 86h32l-5-100c-1-9-5-16-15-19L65 12Z"
        fill={CAMEL}
      />
      <path d="M65 12 50 36l15 16 15-16L65 12Z" fill={CAMEL_DARK} />
      <path
        d="M40 44c-3 28-3 58-1 88M90 44c3 28 3 58 1 88"
        stroke={CAMEL_DARK}
        strokeOpacity="0.6"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <rect x="40" y="80" width="50" height="9" rx="4.5" fill={CLAY_DARK} />
      <circle cx="58" cy="66" r="2.2" fill={INK} />
      <circle cx="72" cy="66" r="2.2" fill={INK} />
    </svg>
  );
}

export function Dress({ className }: SvgProps) {
  return (
    <svg viewBox="0 0 110 150" fill="none" className={className} aria-hidden>
      <path
        d="M55 12c-10 0-17 6-19 14l-2 28h42l-2-28c-2-8-9-14-19-14Z"
        fill={SOFT}
      />
      <path d="M44 13q11 11 22 0" stroke={CLAY} strokeOpacity="0.5" strokeWidth="2" />
      <path
        d="M34 54C22 96 17 119 14 140q41 11 82 0c-3-21-8-44-20-86H34Z"
        fill={SOFT}
      />
      <path
        d="M42 60c-4 26-7 50-8 72M68 60c4 26 7 50 8 72"
        stroke={CLAY}
        strokeOpacity="0.25"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <rect x="33" y="50" width="44" height="7" rx="3.5" fill={CLAY} />
    </svg>
  );
}

export function Knit({ className }: SvgProps) {
  return (
    <svg viewBox="0 0 120 105" fill="none" className={className} aria-hidden>
      <path
        d="M40 26c6-5 12-8 20-8s14 3 20 8l22 12-7 20-9-5 6 43H28l6-43-9 5-7-20 22-12Z"
        fill={CLAY}
      />
      <ellipse cx="60" cy="22" rx="11" ry="5" fill={CLAY_DARK} />
      <path
        d="M34 88h52"
        stroke={CLAY_DARK}
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d="M40 85v6M48 85v6M56 85v6M64 85v6M72 85v6M80 85v6"
        stroke={CLAY}
        strokeOpacity="0.7"
        strokeWidth="1.6"
      />
    </svg>
  );
}

export function Sneaker({ className }: SvgProps) {
  return (
    <svg viewBox="0 0 130 70" fill="none" className={className} aria-hidden>
      <path
        d="M10 46C12 28 24 16 44 14c12-1 16 4 26 12 14 12 30 16 50 20l-2 8H10v-8Z"
        fill={IVORY}
        stroke="#d8d2c6"
        strokeWidth="2"
      />
      <path
        d="M8 46h114q6 0 5 7l-1 3q-1 6-9 6H18q-10 0-10-9v-7Z"
        fill={INK}
      />
      <path
        d="M46 22l8 8M56 18l8 8M66 18l8 8"
        stroke={INK}
        strokeOpacity="0.7"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M44 40q22 6 46 4"
        stroke={CLAY}
        strokeWidth="4.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Bag({ className }: SvgProps) {
  return (
    <svg viewBox="0 0 110 120" fill="none" className={className} aria-hidden>
      <path
        d="M36 40c0-24 38-24 38 0"
        stroke={INK}
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path d="M16 40h78l-6 72H22l-6-72Z" fill={SOFT} />
      <path
        d="M16 40h78l-1.4 14H17.4L16 40Z"
        fill={CAMEL}
        fillOpacity="0.55"
      />
      <path
        d="M24 60c20 5 42 5 62 0"
        stroke={CLAY}
        strokeOpacity="0.35"
        strokeWidth="2"
        strokeDasharray="4 5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Hat({ className }: SvgProps) {
  return (
    <svg viewBox="0 0 130 80" fill="none" className={className} aria-hidden>
      <path
        d="M34 56c0-28 10-42 31-42s31 14 31 42H34Z"
        fill={CAMEL}
      />
      <ellipse cx="65" cy="58" rx="58" ry="14" fill={CAMEL_DARK} />
      <ellipse cx="65" cy="56" rx="58" ry="14" fill={CAMEL} />
      <path d="M34 48h62v10H34Z" fill={INK} fillOpacity="0.85" />
    </svg>
  );
}

/* A fashion-croquis line figure the final outfit lands on. */
export function PersonFigure({ className }: SvgProps) {
  return (
    <svg viewBox="0 0 200 460" fill="none" className={className} aria-hidden>
      <g
        stroke={INK}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.75"
      >
        <circle cx="100" cy="36" r="20" />
        <path d="M100 56v10" />
        <path d="M64 78q36-16 72 0" />
        <path d="M70 80c-4 32-3 60 4 88M130 80c4 32 3 60-4 88" />
        <path d="M74 168q26 10 52 0" />
        <path d="M64 78c-7 32-8 62-4 92M136 78c7 32 8 62 4 92" />
        <circle cx="59" cy="176" r="4" />
        <circle cx="141" cy="176" r="4" />
        <path d="M86 176l-4 124-2 120M114 176l4 124 2 120" />
        <path d="M80 420h-16M120 420h16" opacity="0" />
        <path d="M80 420q-8 2-14 0M120 420q8 2 14 0" />
      </g>
    </svg>
  );
}

/* The wardrobe outline the pile snaps into. Stretches with its wrapper, so
   every stroke uses non-scaling widths. */
export function WardrobeFrame({ className }: SvgProps) {
  return (
    <svg
      viewBox="0 0 640 420"
      preserveAspectRatio="none"
      fill="none"
      className={className}
      aria-hidden
    >
      <rect
        x="5"
        y="5"
        width="630"
        height="410"
        rx="22"
        fill={IVORY}
        fillOpacity="0.85"
        stroke={INK}
        strokeWidth="2.5"
        vectorEffect="non-scaling-stroke"
      />
      {/* hanging rail with hooks */}
      <path
        d="M30 151h580"
        stroke={INK}
        strokeOpacity="0.55"
        strokeWidth="2.5"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      {[0.17, 0.39, 0.61, 0.83].map((f) => (
        <path
          key={f}
          d={`M${f * 640} 151v16`}
          stroke={INK}
          strokeOpacity="0.45"
          strokeWidth="2"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      ))}
      {/* shelf */}
      <path
        d="M30 344h580"
        stroke={INK}
        strokeOpacity="0.55"
        strokeWidth="2.5"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
