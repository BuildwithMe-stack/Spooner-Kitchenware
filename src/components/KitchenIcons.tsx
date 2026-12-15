/**
 * Hand-drawn style line icons for Spooner's categories, plus the hero's
 * cutlery and steam line art. Stroke-based so they can "draw themselves".
 */
type IconProps = { size?: number; className?: string };

const base = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const
};

const paths: Record<string, string[]> = {
  all: ["M4 7h16", "M4 12h16", "M4 17h10"],
  "pots-pans": ["M4 10h16v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z", "M2 10h2M20 10h2", "M8 10a4 4 0 0 1 8 0", "M12 4v2"],
  knives: ["M5 19 17 5c2 2 2 5 0 7l-8 7", "M5 19l-2 2", "M9 15l2 2"],
  plates: ["M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16z", "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"],
  "cups-mugs": ["M5 8h11v7a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z", "M16 10h1.5a2.5 2.5 0 0 1 0 5H16", "M8 3c0 1.5 1 1.5 1 3M12 3c0 1.5 1 1.5 1 3"],
  "kitchen-tools": ["M8 3v6a2 2 0 0 0 4 0V3", "M10 3v18", "M17 3c-2 2-2 6 0 8v10"],
  storage: ["M7 7h10v12a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2z", "M6 4h12v3H6z", "M10 12h4"],
  baking: ["M3 14l9-9 9 9", "M6 11v8h12v-8", "M3 20h18"],
  "electrical-appliances": ["M7 9h10l-1 11H8z", "M10 9V5a2 2 0 0 1 4 0v4", "M17 12h2v4h-2"],
  "restaurant-supplies": ["M7 14a4 4 0 0 1-1-7.9A5 5 0 0 1 17 6a4 4 0 0 1 0 8", "M7 14h10v6H7z"]
};

export function CategoryIcon({ slug, size = 20, className }: IconProps & { slug: string }) {
  const d = paths[slug] ?? paths.all;
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...base}>
      {d.map((line) => (
        <path d={line} key={line} pathLength={1} />
      ))}
    </svg>
  );
}

/** Spoon, fork and knife in line art, with steam curls; draws in on load. */
export function HeroLineArt({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 220 260" aria-hidden="true" {...base} strokeWidth={2.4}>
      {/* steam */}
      <path className="steam s1" d="M70 70c-10-12 10-18 0-32s10-20 0-30" pathLength={1} />
      <path className="steam s2" d="M110 62c-10-12 10-18 0-32s10-20 0-28" pathLength={1} />
      <path className="steam s3" d="M150 70c-10-12 10-18 0-32s10-20 0-30" pathLength={1} />
      {/* fork */}
      <path className="draw d1" d="M62 250V150c-10-4-14-14-14-30V90M62 150c10-4 14-14 14-30V90M62 90v34" pathLength={1} />
      {/* spoon */}
      <path className="draw d2" d="M110 250V150M110 150c-16 0-22-18-22-34s8-30 22-30 22 14 22 30-6 34-22 34z" pathLength={1} />
      {/* knife */}
      <path className="draw d3" d="M158 250V160M158 160V92c14 8 18 30 14 60l-14 8" pathLength={1} />
    </svg>
  );
}
