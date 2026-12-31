import type { ArcFigure, CapsuleFigure, Figure, RailFigure, SectorFigure, SplitFigure } from "@/lib/catalog";

import { BlockStacks, MotifDrawing, ShadedGrid } from "./motif-figure";

import { BeadRing, BorderedMotif, NumberGrid } from "./sequence-figure";

const ink = "#253934";
const gray = "#97aaa1";

const outlines = {
  circle: "M32 6a26 26 0 1 1 0 52a26 26 0 1 1 0-52Z",
  square: "M11 11H53V53H11Z",
  diamond: "M32 5L59 32 32 59 5 32Z",
  triangle: "M32 6L58 52H6Z",
  pentagon: "M32 5L59 25 49 56H15L5 25Z",
  hexagon: "M17 8H47L60 32 47 56H17L4 32Z",
  rectangle: "M6 16H58V48H6Z",
  parallelogram: "M18 14H59L46 50H5Z",
};

const symbols = {
  arrow: "M32 5L56 30H43V57H21V30H8Z",
  flag: "M12 8H55L47 20 55 31H19V56H12Z",
  triangle: outlines.triangle,
  key: "M32 5a14 14 0 0 1 6 27v25H26v-8h-7v-8h7v-9A14 14 0 0 1 32 5Z",
  chevron: "M32 7L56 31 56 50 32 30 8 50 8 31Z",
};

function sectors({ dark, light }: SectorFigure) {
  const edge = (index: number) => {
    const angle = index * Math.PI / 4 - Math.PI / 2;
    return [32 + 28 * Math.cos(angle), 32 + 28 * Math.sin(angle)].join(" ");
  };
  return Array.from({ length: 8 }, (_, index) => (
    <path key={index} d={`M32 32L${edge(index)}A28 28 0 0 1 ${edge(index + 1)}Z`}
      fill={index === dark ? ink : index === light ? gray : "white"} />
  ));
}

function Split({ figure: { shape, side } }: { figure: SplitFigure }) {
  const x = side === "right" ? 32 : 0;
  const y = side === "bottom" ? 32 : 0;
  const width = side === "left" || side === "right" ? 32 : 64;
  const height = width === 32 ? 64 : 32;
  return (
    <svg className="figure drawn-figure" viewBox="0 0 64 64" role="img" aria-label={`${shape}, ${side} half filled`}>
      <path d={outlines[shape]} fill="white" />
      <svg x={x} y={y} width={width} height={height} viewBox={`${x} ${y} ${width} ${height}`} overflow="hidden" aria-hidden="true">
        <path d={outlines[shape]} fill={ink} />
      </svg>
      <path d={outlines[shape]} fill="none" stroke={ink} strokeWidth="2" />
    </svg>
  );
}

function Rails({ slots }: RailFigure) {
  const label = [0, 3].map((start) => slots.slice(start, start + 3).join(", ")).join(". Right rail: ");
  return (
    <svg className="figure drawn-figure" viewBox="0 0 64 64" role="img"
      aria-label={`Left rail: ${label}. Read from top to bottom.`} stroke={ink}>
      <rect x="3" y="3" width="58" height="58" rx="2" fill="white" />
      <path d="M19 4V60M45 4V60" strokeDasharray="3 2" />
      {slots.map((fill, index) => fill === "empty" ? null : (
        <circle key={index} cx={index < 3 ? 19 : 45} cy={14 + index % 3 * 18}
          r="7" strokeWidth="1.8" fill={fill === "filled" ? ink : "white"} />
      ))}
    </svg>
  );
}

function CornerArc({ corner, size, dashed }: ArcFigure) {
  const radius = [15, 23, 31][size];
  const label = `${["Small", "Medium", "Large"][size]} ${dashed ? "dashed" : "solid"} arc, ${["top left", "top right", "bottom right", "bottom left"][corner]}`;
  return (
    <svg className="figure drawn-figure" viewBox="0 0 64 64" role="img" aria-label={label} stroke={ink} strokeWidth="2">
      <rect x="5" y="5" width="54" height="54" fill="white" />
      <path d={`M${5 + radius} 5A${radius} ${radius} 0 0 1 5 ${5 + radius}`}
        transform={`rotate(${corner * 90} 32 32)`} fill="none" strokeDasharray={dashed ? "3 2" : undefined} />
    </svg>
  );
}

function Capsule({ pointsLeft, inner, outer, fill }: CapsuleFigure) {
  const innerFilled = fill === "inner" || fill === "both";
  const outerFilled = fill === "outer" || fill === "both";
  const label = `Points ${pointsLeft ? "left" : "right"}. Inside: ${innerFilled ? "filled" : "open"} ${inner}. Outside: ${outerFilled ? "filled" : "open"} ${outer}.`;
  const token = (shape: CapsuleFigure["inner"], x: number, filled: boolean) => (
    <path d={outlines[shape]} transform={`translate(${x} 32) scale(.24) translate(-32 -32)`}
      strokeWidth="7" fill={filled ? ink : "white"} />
  );
  return (
    <svg className="figure drawn-figure" viewBox="0 0 64 64" role="img" aria-label={label} stroke={ink} strokeLinejoin="round">
      <g transform={pointsLeft ? "translate(64 0) scale(-1 1)" : undefined}>
        <path d="M9 17H24Q40 17 48 32Q40 47 24 47H9Q1 32 9 17Z" fill="white" strokeWidth="1.8" />
        {token(inner, 23, innerFilled)}
        {token(outer, 55, outerFilled)}
      </g>
    </svg>
  );
}

export function SpatialFigure({ figure }: { figure: Extract<Figure, { kind: string }> }) {
  if (figure.kind === "sectors") {
    return <svg className="figure drawn-figure" viewBox="0 0 64 64" role="img"
      aria-label={`Eight sectors from the top clockwise. Dark: ${figure.dark + 1}. Light: ${figure.light + 1}.`}
      stroke={ink} strokeWidth="1.25">{sectors(figure)}</svg>;
  }
  if (figure.kind === "split") return <Split figure={figure} />;
  if (figure.kind === "rails") return <Rails {...figure} />;
  if (figure.kind === "cornerArc") return <CornerArc {...figure} />;
  if (figure.kind === "capsule") return <Capsule {...figure} />;
  if (figure.kind === "areaGrid") return <ShadedGrid {...figure} />;
  if (figure.kind === "blocks") return <BlockStacks {...figure} />;
  if (figure.kind === "numberGrid") return <NumberGrid {...figure} />;
  if (figure.kind === "beadCycle") return <BeadRing {...figure} />;
  if (figure.kind === "borderedMotif") return <BorderedMotif {...figure} />;
  if (figure.kind !== "symbols") return <MotifDrawing figure={figure} />;
  const fills = ["white", gray, ink];
  const directions = ["up", "right", "down", "left"];
  const label = figure.symbols.map(({ shape, turn, shade }) => `${["white", "gray", "dark"][shade]} ${shape}, ${directions[turn]}`).join("; ");
  return (
    <svg className="figure drawn-figure" viewBox="0 0 64 64" role="img" aria-label={`Symbols in reading order: ${label}`} stroke={ink} strokeLinejoin="round">
      {figure.symbols.map(({ shape, turn, shade }, index) => (
        <g key={shape} transform={`translate(${(index % 2) * 32} ${Math.floor(index / 2) * 32}) scale(.5)`}>
          <path d={symbols[shape]} transform={`rotate(${turn * 90} 32 32)`} fill={fills[shade]} strokeWidth="2.8" />
        </g>
      ))}
    </svg>
  );
}
