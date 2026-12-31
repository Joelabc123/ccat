export const areas = {
  verbal: "Sprachverständnis",
  math: "Mathematik & Logik",
  spatial: "Räumliches Denken",
} as const;

export type Area = keyof typeof areas;

export const families = {
  antonym: { area: "verbal", label: "Antonyme" },
  synonym: { area: "verbal", label: "Synonyme" },
  analogy: { area: "verbal", label: "Wortanalogien" },
  completion: { area: "verbal", label: "Satzergänzung" },
  comparison: { area: "verbal", label: "Zeichenvergleich" },
  wordOdd: { area: "verbal", label: "Wortausreißer" },
  arithmetic: { area: "math", label: "Kopfrechnen & Algebra" },
  numberComparison: { area: "math", label: "Zahlenwerte vergleichen" },
  ratio: { area: "math", label: "Anteile, Prozente & Verhältnisse" },
  wordProblem: { area: "math", label: "Textaufgaben" },
  combinations: { area: "math", label: "Kombinationen" },
  numberSeries: { area: "math", label: "Zahlenfolgen" },
  letterSeries: { area: "math", label: "Buchstabenfolgen" },
  data: { area: "math", label: "Tabellen & Diagramme" },
  syllogism: { area: "math", label: "Aussagenlogik" },
  grouping: { area: "math", label: "Zuordnung mit Regeln" },
  ordering: { area: "math", label: "Reihenfolge & Anordnung" },
  rotation: { area: "spatial", label: "Rotation" },
  reflection: { area: "spatial", label: "Spiegelung" },
  figureSeries: { area: "spatial", label: "Figurenfolge" },
  matrix: { area: "spatial", label: "Figurenmatrix" },
  figureOdd: { area: "spatial", label: "Figurenausreißer" },
  figureComparison: { area: "spatial", label: "Figurenvergleich" },
} as const satisfies Record<string, { area: Area; label: string }>;

export type Family = keyof typeof families;
export const difficultyLevels = [1, 2, 3, 4] as const;
export type Difficulty = typeof difficultyLevels[number];

export function isDifficulty(value: unknown): value is Difficulty {
  return difficultyLevels.some((level) => level === value);
}
export type Mode = "drill" | "mock";
export type Outcome = "correct" | "wrong" | "skipped" | "unseen" | "unanswered";
export const shapes = ["circle", "square", "diamond", "triangle", "pentagon", "hexagon"] as const;
export type Shape = typeof shapes[number] | "rectangle" | "parallelogram";
export type GridFigure = { cells: number[]; size?: 4 };
export type SectorFigure = { kind: "sectors"; dark: number; light: number };
export type SplitFigure = { kind: "split"; shape: Shape; side: "left" | "right" | "top" | "bottom" };
export type SymbolFigure = {
  kind: "symbols";
  symbols: { shape: "arrow" | "flag" | "triangle" | "key" | "chevron"; turn: number; shade: number }[];
};
export type RailFigure = { kind: "rails"; slots: ("empty" | "open" | "filled")[] };
export type ArcFigure = { kind: "cornerArc"; corner: number; size: number; dashed: boolean };
export type CapsuleFigure = {
  kind: "capsule";
  pointsLeft: boolean;
  inner: "circle" | "diamond";
  outer: "circle" | "diamond";
  fill: "inner" | "outer" | "both" | "neither";
};
export type AreaFigure = { kind: "areaGrid"; columns: number; masks: number[] };
export type BlockFigure = { kind: "blocks"; stacks: ("cube" | "cylinder")[][] };
export const motifs = ["cross", "arch", "kite", "star", "crescent", "triangle", "ring", "bolt"] as const;
export type Motif = typeof motifs[number];
export type MotifTile = { kind: "motifTile"; motif: Motif; shade: number };
export type CornerTile = {
  kind: "cornerTile";
  corner: number;
  motif: Motif;
  shade: number;
  darkBackground: boolean;
  line: "left-solid" | "right-solid" | "left-dashed" | "right-dashed";
};
export type CompoundFigure = {
  kind: "compound";
  center: Motif;
  outer: Motif;
  barTurn: number;
  motifTurn: number;
};
export type StripedFigure = {
  kind: "stripedTile";
  vertical: boolean;
  lines: number[];
  markers: [number, number][];
  marker: "ring" | "diamond" | "square";
};
export type NumberGridFigure = { kind: "numberGrid"; columns: 2 | 4; values: (number | null)[] };
export type BeadFigure = {
  kind: "beadCycle";
  beads: number;
  start: number;
  open: number;
  band: "clear" | "split" | "solid";
  arrow: number;
};
export type BorderedMotifFigure = {
  kind: "borderedMotif";
  motif: Motif;
  turn: number;
  frame: "none" | "circle" | "square";
  edge: "left" | "top" | "right" | "bottom";
  bar: number;
};
export type Figure = GridFigure | { outer: Shape; middle?: Shape; inner: Shape }
  | SectorFigure | SplitFigure | SymbolFigure | RailFigure | ArcFigure | CapsuleFigure
  | AreaFigure | BlockFigure | MotifTile | CornerTile | CompoundFigure | StripedFigure
  | NumberGridFigure | BeadFigure | BorderedMotifFigure;
export type Stimulus =
  | { kind: "figures"; columns: number; figures: (Figure | null)[] }
  | { kind: "table"; headers: string[]; rows: [string, ...(string | number)[]][] }
  | { kind: "bars"; headers: [string, string]; rows: [string, number][] };

export type Choice = { id: string; text?: string; figure?: Figure; misconception?: string };
export type Question = {
  family: Family;
  difficulty: Difficulty;
  fingerprint: string;
  prompt: string;
  stimulus?: Stimulus;
  options: Choice[];
  correctId: string;
  hint: string;
  explanation: string;
  version: 1 | 2;
};

export type PublicQuestion = Omit<Question, "correctId" | "hint" | "explanation" | "fingerprint" | "options"> & {
  options: Omit<Choice, "misconception">[];
};

export type Summary = {
  total: number;
  correct: number;
  wrong: number;
  skipped: number;
  unseen: number;
  unanswered: number;
  hinted: number;
  answered: number;
  medianMs: number | null;
};

export type AttemptSummary = {
  id: string;
  mode: Mode;
  target: string;
  version: string;
  language: string;
  durationMs: number;
  startedAt: number;
  endedAt: number | null;
  reason: "finished" | "timeout" | "abandoned" | null;
  repeated: number;
  summary: Summary;
};

export type AnswerReview = {
  position: number;
  question: Question;
  selectedId: string | null;
  outcome: Outcome;
  elapsedMs: number | null;
  hinted: boolean;
};

export type AttemptView =
  | (AttemptSummary & { phase: "review"; answers: AnswerReview[] })
  | (AttemptSummary & { phase: "question" | "feedback"; position: number; serverNow: number; remainingMs: number;
      question: PublicQuestion; hint: string | null; feedback: AnswerReview | null });

export function isArea(value: string): value is Area {
  return Object.hasOwn(areas, value);
}

export function isFamily(value: string): value is Family {
  return Object.hasOwn(families, value);
}

export function familyKeys(): Family[] {
  return Object.keys(families).filter(isFamily);
}
