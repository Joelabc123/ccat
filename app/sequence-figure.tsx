import type { BeadFigure, BorderedMotifFigure, NumberGridFigure } from "@/lib/catalog";
import { MotifShape } from "./motif-figure";

const ink = "#253934";
const directions = ["up", "right", "down", "left"];

export function NumberGrid({ columns, values }: NumberGridFigure) {
  const size = columns === 4 ? 25 : 30;
  const rows = values.length / columns;
  const label = Array.from({ length: rows }, (_, row) =>
    `Row ${row + 1}: ${values.slice(row * columns, (row + 1) * columns).map((value) => value ?? "missing").join(", ")}`).join("; ");
  return (
    <svg className={columns === 4 ? "number-grid" : "figure drawn-figure number-grid-option"}
      viewBox={`0 0 ${columns * size + 2} ${rows * size + 2}`} role="img" aria-label={label}>
      <g transform="translate(1 1)" textAnchor="middle" dominantBaseline="central" fontSize={columns === 4 ? 11 : 15} fill={ink}>
        {values.map((value, i) => (
          <g key={i} transform={`translate(${i % columns * size} ${Math.floor(i / columns) * size})`}>
            <rect width={size} height={size} fill={value === null ? "#e6ede7" : "white"} stroke={ink} strokeWidth=".55" />
            <text x={size / 2} y={size / 2}>{value ?? "?"}</text>
          </g>
        ))}
      </g>
    </svg>
  );
}

export function BeadRing({ beads, start, open, band, arrow }: BeadFigure) {
  const radius = beads > 10 ? 3.9 : 4.5;
  const label = `Ring of ${beads} beads. ${open} open beads clockwise from position ${start + 1}, counting from the top. ${band} band. Arrow points ${directions[arrow]}.`;
  return (
    <svg className="figure drawn-figure" viewBox="0 0 64 64" role="img" aria-label={label} strokeLinejoin="round">
      <rect x="3" y="3" width="58" height="58" fill="white" stroke={ink} />
      {band === "solid" && <path d="M3 3H61V11H3Z" fill={ink} />}
      {band === "split" && <path d="M3 3H23V11H3ZM41 3H61V11H41Z" fill={ink} />}
      {Array.from({ length: beads }, (_, i) => {
        const angle = i * 2 * Math.PI / beads - Math.PI / 2;
        const isOpen = (i - start + beads) % beads < open;
        return <circle key={i} cx={32 + Math.cos(angle) * 17} cy={34 + Math.sin(angle) * 17} r={radius}
          stroke={ink} strokeWidth="1.5" fill={isOpen ? "white" : ink} />;
      })}
      <path d="M11 45L15 50H12.5V57H9.5V50H7Z" transform={`rotate(${arrow * 90} 11 51)`} fill={ink} />
    </svg>
  );
}

export function BorderedMotif({ motif, turn, frame, edge, bar }: BorderedMotifFigure) {
  const rotation = { left: 0, top: 90, right: 180, bottom: 270 }[edge];
  const label = `${motif} rotated ${turn * 90} degrees clockwise. ${frame === "none" ? "No" : frame} frame. Bar on the ${edge}, length ${bar} of 8.`;
  return (
    <svg className="figure drawn-figure" viewBox="0 0 64 64" role="img" aria-label={label} strokeLinejoin="round">
      <rect x="3" y="3" width="58" height="58" fill="white" stroke={ink} />
      <rect x="3" y="3" width="6" height={bar * 58 / 8} fill={ink} transform={`rotate(${rotation} 32 32)`} />
      {frame === "circle" && <circle cx="32" cy="32" r="20" fill="none" stroke={ink} strokeWidth="1.4" />}
      {frame === "square" && <rect x="13" y="13" width="38" height="38" fill="none" stroke={ink} strokeWidth="1.4" />}
      <MotifShape motif={motif} fill={ink} transform={`translate(16 16) scale(.5) rotate(${turn * 90} 32 32)`} />
    </svg>
  );
}
