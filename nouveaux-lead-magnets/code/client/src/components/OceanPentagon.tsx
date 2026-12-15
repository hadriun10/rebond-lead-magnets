import { OCEAN_DIMENSIONS, OCEAN_ORDER, type OceanDimension, type OceanScores } from "@shared/ocean";

const PENTAGON_CSS = ".opent{max-width:100%;height:auto;overflow:visible}.opent-animate .opent-shape{transform-origin:150px 150px;animation:opent-grow 1.2s cubic-bezier(.2,.8,.2,1) both}@keyframes opent-grow{from{transform:scale(.05);opacity:.2}to{transform:scale(1);opacity:1}}@media(prefers-reduced-motion:reduce){.opent-animate .opent-shape{animation:none}}";

/** The RIASEC hexagon redrawn for the five OCEAN traits: same grid, shape and labels, five branches. */
export function OceanPentagon({ scores, highlight = [], size = 320, animate = false, locale = "fr", dark = false }: {
  scores: OceanScores; highlight?: OceanDimension[]; size?: number; animate?: boolean; locale?: "fr" | "en"; dark?: boolean;
}) {
  const center = 150;
  const radius = 104;
  const point = (index: number, ratio: number) => {
    const angle = Math.PI * 2 * index / 5 - Math.PI / 2;
    return [center + Math.cos(angle) * radius * ratio, center + Math.sin(angle) * radius * ratio] as const;
  };
  const ink = dark ? "#e3eedc" : "#123d28";
  const grid = dark ? "rgba(255,255,255,.18)" : "#dce5d9";
  const name = (dim: OceanDimension) => locale === "en" ? OCEAN_DIMENSIONS[dim].labelEn : OCEAN_DIMENSIONS[dim].label;
  const chartLabel = OCEAN_ORDER.map(dim =>
    name(dim) + " " + Math.round(scores[dim]) + (locale === "en" ? " out of " : " sur ") + "100").join(", ");
  const rings = [.25, .5, .75, 1].map(level => <polygon key={level}
    points={OCEAN_ORDER.map((_, i) => point(i, level).join(",")).join(" ")}
    fill="none" stroke={grid} strokeWidth="1" />);
  const axes = OCEAN_ORDER.map((_, i) => {
    const [x, y] = point(i, 1);
    return <line key={i} x1={center} y1={center} x2={x} y2={y} stroke={grid} strokeWidth="1" />;
  });
  const labels = OCEAN_ORDER.map((dim, i) => {
    const [x, y] = point(i, 1.24);
    const strong = highlight.includes(dim);
    const label = name(dim);
    // « Stabilité émotionnelle » is long: two lines keep it inside the chart on a phone.
    const lines = label.length > 14 && label.includes(" ") ? [label.slice(0, label.indexOf(" ")), label.slice(label.indexOf(" ") + 1)] : [label];
    return <g key={dim}>
      <text x={x} y={y - 6} textAnchor="middle" fontSize={strong ? 22 : 18} fontWeight="700"
        fill={strong ? (dark ? "#57c84d" : "#2d9326") : ink}>{OCEAN_DIMENSIONS[dim].letter}</text>
      <text x={x} y={y + 12} textAnchor="middle" fontSize="10" fill={ink} opacity=".8">
        {lines.map((line, index) => <tspan key={line} x={x} dy={index === 0 ? 0 : 11}>{line}</tspan>)}
      </text>
    </g>;
  });
  const shapePoints = OCEAN_ORDER.map((dim, i) => point(i, Math.max(.04, scores[dim] / 100)).join(",")).join(" ");
  return <svg viewBox="0 0 300 300" width={size} height={size} role="img" aria-label={chartLabel}
    className={animate ? "opent opent-animate" : "opent"}>
    <style>{PENTAGON_CSS}</style>
    {rings}
    {axes}
    <polygon className="opent-shape" points={shapePoints} fill="#57c84d" fillOpacity={dark ? .55 : .35}
      stroke="#2d9326" strokeWidth="2.5" strokeLinejoin="round" />
    {labels}
  </svg>;
}
