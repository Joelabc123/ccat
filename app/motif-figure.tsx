import type { AreaFigure, BlockFigure, CompoundFigure, CornerTile, Motif, MotifTile, StripedFigure } from "@/lib/catalog";

const ink = "#253934";
const gray = "#97aaa1";
const fills = ["white", gray, ink];
const shadeNames = ["white", "gray", "dark"];
const motifPaths: Record<Motif, string> = {
  cross: "M26 8H38V26H56V38H38V56H26V38H8V26H26Z",
  arch: "M6 48a26 26 0 0 1 52 0H44a12 12 0 0 0-24 0Z",
  kite: "M32 6L53 24 32 58 11 24Z",
  star: "M32 5L39 23 58 23 43 36 49 56 32 44 15 56 21 36 6 23 25 23Z",
  crescent: "M47 9A26 26 0 1 0 47 55A24 24 0 0 1 47 9Z",
  triangle: "M32 6L58 53H6Z",
  ring: "M32 7a25 25 0 1 1 0 50a25 25 0 1 1 0-50ZM32 21a11 11 0 1 0 0 22a11 11 0 1 0 0-22Z",
  bolt: "M35 5H53L40 25H54L22 59 29 36H11Z",
};

export function ShadedGrid({ columns, masks }: AreaFigure) {
  const size = 24;
  const rows = masks.length / columns;
  const triangles = ["M0 0H24L12 12Z", "M24 0V24L12 12Z", "M24 24H0L12 12Z", "M0 24V0L12 12Z"];
  const directions = ["top", "right", "bottom", "left"];
  const description = masks.map((mask, index) => {
    const parts = directions.filter((_, part) => (mask & 1 << part) !== 0);
    const coverage = mask === 0 ? "empty" : mask === 15 ? "fully shaded" : `shaded toward the ${parts.join(" and ")}`;
    return `Row ${Math.floor(index / columns) + 1}, column ${index % columns + 1}: ${coverage}`;
  }).join("; ");
  return (
    <svg className="shaded-grid" viewBox={`0 0 ${columns * size + 2} ${rows * size + 2}`} role="img"
      aria-label={`Grid with ${rows} rows and ${columns} columns. Each field can be divided into four equal triangles. ${description}`}>
      <g transform="translate(1 1)">
        {masks.map((mask, index) => (
          <g key={index} transform={`translate(${index % columns * size} ${Math.floor(index / columns) * size})`}>
            <rect width={size} height={size} fill={mask === 15 ? ink : "white"} />
            {mask !== 15 && triangles.map((path, part) => (mask & 1 << part) !== 0 && (
              <path key={part} d={path} fill={ink} stroke={ink} strokeWidth=".15" />
            ))}
            <rect width={size} height={size} fill="none" stroke="#71817b" strokeWidth="1" />
          </g>
        ))}
        <rect width={columns * size} height={rows * size} fill="none" stroke={ink} strokeWidth="1.5" />
      </g>
    </svg>
  );
}

export function BlockStacks({ stacks }: BlockFigure) {
  const label = stacks.map((stack, index) => `Stack ${index + 1}: ${stack.join(", ")}`).join("; ");
  return (
    <svg className="block-figure" viewBox="0 0 126 55" role="img" aria-label={`Stacks from left to right, each read from bottom to top. ${label}`}
      stroke={ink} strokeWidth="1.15" strokeLinejoin="round">
      {stacks.map((stack, column) => stack.map((block, level) => (
        <g key={`${column}-${level}`} transform={`translate(${(126 - stacks.length * 22) / 2 + column * 22} ${39 - level * 10})`}>
          {block === "cube" ? (
            <>
              <path d="M1 0L6 -4H21L16 0V10H1Z" fill="white" />
              <path d="M16 0L21 -4V6L16 10Z" fill="#c8d3cd" />
              <path d="M1 0H16M16 0V10" fill="none" />
            </>
          ) : (
            <>
              <path d="M2 0V9a8 3 0 0 0 16 0V0Z" fill="#dbe5e0" />
              <ellipse cx="10" cy="0" rx="8" ry="3" fill="white" />
            </>
          )}
        </g>
      )))}
    </svg>
  );
}

export function MotifShape({ motif, fill, transform }: { motif: Motif; fill: string; transform?: string }) {
  return <path d={motifPaths[motif]} fill={fill} fillRule="evenodd" transform={transform} />;
}

export function MotifDrawing({ figure }: { figure: MotifTile | CornerTile | CompoundFigure | StripedFigure }) {
  if (figure.kind === "motifTile") {
    return (
      <svg className="figure drawn-figure" viewBox="0 0 64 64" role="img" aria-label={`${shadeNames[figure.shade]} ${figure.motif}`}
        stroke={ink} strokeWidth="2" strokeLinejoin="round">
        <MotifShape motif={figure.motif} fill={fills[figure.shade]} />
      </svg>
    );
  }
  if (figure.kind === "cornerTile") {
    const [side, style] = figure.line.split("-");
    const lineX = side === "left" ? 4 : 60;
    const cornerNames = ["top left", "top right", "bottom right", "bottom left"];
    return (
      <svg className="figure drawn-figure" viewBox="0 0 64 64" role="img"
        aria-label={`${figure.darkBackground ? "Gray" : "White"} tile. Corner mark: ${cornerNames[figure.corner]}. ${shadeNames[figure.shade]} ${figure.motif}. ${style} line on the ${side}.`}
        stroke={ink} strokeWidth="1.8" strokeLinejoin="round">
        <rect x="10" y="9" width="44" height="46" fill={figure.darkBackground ? "#b3c3bb" : "white"} />
        <path d={`M${lineX} 9V55`} strokeWidth="2.5" strokeDasharray={style === "dashed" ? "5 3" : undefined} />
        <MotifShape motif={figure.motif} fill={fills[figure.shade]} transform="translate(16 16) scale(.5)" />
        <path d="M12 12H24L12 24Z" fill={ink} transform={`rotate(${figure.corner * 90} 32 32)`} />
      </svg>
    );
  }
  if (figure.kind === "compound") {
    const direction = ["top", "top right", "right", "bottom right", "bottom", "bottom left", "left", "top left"];
    return (
      <svg className="figure drawn-figure" viewBox="0 0 64 64" role="img"
        aria-label={`${figure.center} at center, bar at ${direction[figure.barTurn]}, ${figure.outer} at ${direction[figure.motifTurn]}.`}
        stroke={ink} strokeLinejoin="round">
        <rect x="15" y="10" width="34" height="12" fill="#e1e9e4" strokeWidth="1.5" transform={`rotate(${figure.barTurn * 45} 32 32)`} />
        <g strokeWidth="3.7">
          <MotifShape motif={figure.outer} fill="none" transform={`rotate(${figure.motifTurn * 45} 32 32) translate(20 1) scale(.375)`} />
          <MotifShape motif={figure.center} fill="none" transform="translate(15 15) scale(.53125)" />
        </g>
      </svg>
    );
  }
  const position = (index: number) => index * 5 + 5;
  const axis = figure.vertical ? "column" : "row";
  const label = `${figure.vertical ? "Vertical" : "Horizontal"} lines at ${figure.lines.join(", ")}. ${figure.marker} centers at ${axis} positions ${figure.markers.map(([cross]) => cross).join(" and ")}.`;
  return (
    <svg className="figure drawn-figure" viewBox="0 0 80 80" role="img" aria-label={label} stroke={ink}>
      <rect x="3" y="3" width="74" height="74" fill="white" strokeWidth="1.7" />
      <g transform={figure.vertical ? undefined : "matrix(0 1 1 0 0 0)"}>
        {figure.lines.map((line) => <path key={line} d={`M${position(line)} 4V76`} strokeWidth="1.3" />)}
        {figure.markers.map(([cross, track]) => (
          <g key={track} transform={`translate(${position(cross)} ${position(track)})`} strokeWidth="1.8">
            {figure.marker === "ring" && <circle r="4.3" fill="white" />}
            {figure.marker === "diamond" && <path d="M0 -5L5 0 0 5 -5 0Z" fill="white" />}
            {figure.marker === "square" && <rect x="-4" y="-4" width="8" height="8" fill="white" />}
            <circle r="1.15" fill={ink} stroke="none" />
          </g>
        ))}
      </g>
    </svg>
  );
}
