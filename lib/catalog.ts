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
  ratio: { area: "math", label: "Anteile, Prozente & Verhältnisse" },
  wordProblem: { area: "math", label: "Textaufgaben" },
  numberSeries: { area: "math", label: "Zahlenfolgen" },
  letterSeries: { area: "math", label: "Buchstabenfolgen" },
  data: { area: "math", label: "Tabellen & Diagramme" },
  syllogism: { area: "math", label: "Aussagenlogik" },
  ordering: { area: "math", label: "Reihenfolge & Anordnung" },
  rotation: { area: "spatial", label: "Rotation" },
  reflection: { area: "spatial", label: "Spiegelung" },
  figureSeries: { area: "spatial", label: "Figurenfolge" },
  matrix: { area: "spatial", label: "Figurenmatrix" },
  figureOdd: { area: "spatial", label: "Figurenausreißer" },
} as const satisfies Record<string, { area: Area; label: string }>;

export type Family = keyof typeof families;
export type Difficulty = 1 | 2 | 3;
export type Mode = "drill" | "mock";
export type Outcome = "correct" | "wrong" | "skipped" | "unseen" | "unanswered";
export const shapes = ["circle", "square", "diamond", "triangle", "pentagon", "hexagon"] as const;
export type Shape = typeof shapes[number];
export type GridFigure = { cells: number[] };
export type Figure = GridFigure | { outer: Shape; inner: Shape };
export type Stimulus =
  | { kind: "figures"; columns: number; figures: (GridFigure | null)[] }
  | { kind: "table" | "bars"; headers: [string, string]; rows: [string, number][] };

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
