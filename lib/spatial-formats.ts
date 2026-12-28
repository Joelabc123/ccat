import type { Difficulty, SectorFigure, SplitFigure, SymbolFigure } from "./catalog.ts";
import type { Draft, Random } from "./question-generation.ts";

export function sectorSeries(r: Random, difficulty: Difficulty): Draft {
  const dark = r.integer(0, 7);
  const light = (dark + r.pick([1, 3, 5, 7])) % 8;
  const step = r.pick([-1, 1]);
  const lightStep = difficulty >= 3 ? -step * (difficulty === 4 ? 3 : 1) : step;
  const frame = (i: number): SectorFigure => ({
    kind: "sectors",
    dark: (dark + i * step + 16) % 8,
    light: (light + i * lightStep + 16) % 8,
  });
  const answer = frame(5);
  const wrong = [[2, 0], [0, 2], [6, 0], [2, 2]].map(([a, b]) => ({
    figure: { ...answer, dark: (answer.dark + a) % 8, light: (answer.light + b) % 8 },
  }));
  const direction = step > 0 ? "im Uhrzeigersinn" : "gegen den Uhrzeigersinn";
  return {
    prompt: "Which circle comes next in the sequence?",
    stimulus: { kind: "figures", columns: 6, figures: [...Array.from({ length: 5 }, (_, i) => frame(i)), null] },
    correct: { figure: answer }, wrong,
    hint: "Verfolge den dunklen und den hellen Sektor getrennt.",
    explanation: difficulty >= 3
      ? `Der dunkle Sektor wandert pro Schritt ein Feld ${direction}. Der helle wandert ${difficulty === 4 ? "drei Felder" : "ein Feld"} in die Gegenrichtung.`
      : `Beide schattierten Sektoren wandern pro Schritt ein Feld ${direction}.`,
  };
}

export function shadedOdd(r: Random, difficulty: Difficulty): Draft {
  const [odd, ...rest] = r.shuffle(["circle", "square", "diamond", "rectangle", "hexagon"] as const);
  const sides = ["left", "right", "top", "bottom"] as const;
  const side = r.integer(0, 3);
  const other = difficulty >= 3 ? (side + r.pick([2, 3])) % 4 : side ^ 1;
  const half = (shape: SplitFigure["shape"], side: SplitFigure["side"]) => ({ figure: { kind: "split" as const, shape, side } });
  const names = ["linke", "rechte", "obere", "untere"];
  return {
    prompt: "Which figure does not belong with the others?",
    correct: half(odd, sides[other]),
    wrong: rest.map((shape) => half(shape, sides[side])),
    hint: "Vergleiche bei allen fünf Figuren die Lage der gefüllten Hälfte.",
    explanation: `In vier Figuren ist die ${names[side]} Hälfte gefüllt. Beim Ausreißer ist es die ${names[other]} Hälfte.`,
  };
}

export function symbolMatrix(r: Random, difficulty: Difficulty): Draft {
  const shapes = r.shuffle(["arrow", "flag", "triangle", "key", "chevron"] as const).slice(0, 4);
  const slots = r.shuffle([0, 1, 2, 3]).slice(0, 3);
  const turning = difficulty >= 3 ? slots : Array(3).fill(slots[0]);
  const shading = difficulty >= 3 ? r.shuffle(slots) : Array(3).fill(slots[1]);
  const turns = shapes.map(() => r.integer(0, 3));
  const shades = shapes.map(() => r.integer(0, 2));
  const direction = r.pick([1, 3]);
  const shadeStep = r.pick([1, 2]);
  const frame = (row: number, col: number): SymbolFigure => ({
    kind: "symbols",
    symbols: shapes.map((shape, slot) => ({
      shape,
      turn: (turns[slot] + (slot === turning[row] ? col * direction : 0)) % 4,
      shade: (shades[slot] + (slot === shading[col] ? row * shadeStep : 0)) % 3,
    })),
  });
  const answer = frame(2, 2);
  const wrong = [[1, 0], [0, 1], [1, 1], [2, 0]].map(([turn, shade]) => ({
    figure: {
      ...answer,
      symbols: answer.symbols.map((symbol, slot) => ({
        ...symbol,
        turn: (symbol.turn + (slot === turning[2] ? turn : 0)) % 4,
        shade: (symbol.shade + (slot === shading[2] ? shade : 0)) % 3,
      })),
    },
  }));
  const position = ["oben links", "oben rechts", "unten links", "unten rechts"];
  return {
    prompt: "Which tile completes the matrix?",
    stimulus: { kind: "figures", columns: 3, figures: [...Array.from({ length: 8 }, (_, i) => frame(Math.floor(i / 3), i % 3)), null] },
    correct: { figure: answer }, wrong,
    hint: "Vergleiche die Drehungen von links nach rechts und die Füllungen von oben nach unten.",
    explanation: `In der letzten Zeile dreht sich das Symbol ${position[turning[2]]} pro Schritt um 90° ${direction === 1 ? "im" : "gegen den"} Uhrzeigersinn. In der letzten Spalte durchläuft das Symbol ${position[shading[2]]} die Füllungen in dieser Reihenfolge: ${Array.from({ length: 3 }, (_, row) => ["weiß", "grau", "dunkel"][frame(row, 2).symbols[shading[2]].shade]).join(" → ")}.`,
  };
}
