import type { ArcFigure, CapsuleFigure, Difficulty, RailFigure, SectorFigure, SplitFigure, SymbolFigure } from "./catalog.ts";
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

export function railSeries(r: Random, difficulty: Difficulty): Draft {
  const leftStart = r.integer(0, 2);
  const leftStep = r.pick([1, 2]);
  const rightRows = r.shuffle([0, 1, 2]);
  const leftStartsFilled = r.pick([false, true]);
  const rightStartsFilled = r.pick([false, true]);
  const frames = Array.from({ length: 6 }, (_, index): RailFigure => {
    const slots: RailFigure["slots"] = Array(6).fill("empty");
    const left = (leftStart + index * leftStep) % 3;
    const right = rightRows[difficulty >= 3 ? index % 3 : 0];
    slots[left] = leftStartsFilled !== (difficulty >= 3 && index % 2 === 1) ? "filled" : "open";
    slots[3 + right] = rightStartsFilled !== (difficulty === 4 && index % 2 === 1) ? "filled" : "open";
    if (difficulty === 1 && index % 3 !== 0) slots[3 + rightRows[index % 3]] = "open";
    return { kind: "rails", slots };
  });
  const answer = frames[5];
  const shifts = [[1, 0], [0, 1], [1, 1], [2, 0]].slice(0, difficulty >= 3 ? 6 - difficulty : 4);
  const wrong = shifts.map(([leftShift, rightShift]) => ({
    figure: {
      ...answer,
      slots: answer.slots.map((_, slot) => slot < 3
        ? answer.slots[(slot + leftShift) % 3]
        : answer.slots[3 + (slot - 3 + rightShift) % 3]),
    },
  }));
  const wrongFills = difficulty === 4 ? [0, 1] : difficulty === 3 ? [0] : [];
  for (const rail of wrongFills) {
    wrong.push({
      figure: {
        ...answer,
        slots: answer.slots.map((fill, slot) => Math.floor(slot / 3) !== rail || fill === "empty"
          ? fill
          : fill === "open" ? "filled" : "open"),
      },
    });
  }
  const direction = leftStep === 1 ? "unten" : "oben";
  const explanation = {
    1: "Die Bilder wiederholen sich in Dreiergruppen. An sechster Stelle erscheint wieder das dritte Bild.",
    2: `Links wandert der Kreis pro Bild eine Position nach ${direction} und springt am Rand auf die Gegenseite. Rechts bleibt er stehen.`,
    3: "Auf beiden Spuren wiederholen sich die Positionen nach drei Bildern. Links wechselt die Füllung bei jedem Schritt, rechts bleibt sie gleich.",
    4: "Auf beiden Spuren wiederholen sich die Positionen nach drei Bildern. Beide Kreise wechseln bei jedem Schritt zwischen offen und gefüllt.",
  }[difficulty];
  return {
    prompt: "Which tile comes next in the sequence?",
    stimulus: { kind: "figures", columns: 6, figures: [...frames.slice(0, 5), null] },
    correct: { figure: answer }, wrong,
    hint: "Verfolge Position und Füllung auf jeder Spur getrennt.",
    explanation,
  };
}

export function cornerArcMatrix(r: Random, difficulty: Difficulty): Draft {
  const start = r.integer(0, 3);
  const horizontal = r.pick([1, 3]);
  const vertical = difficulty <= 2 ? 4 - horizontal : r.pick([2, horizontal]);
  const sizeStart = difficulty === 1 ? 1 : r.integer(0, 2);
  const sizeStep = difficulty >= 2 ? r.pick([1, 2]) : 0;
  const sizeDown = difficulty >= 3 ? 3 - sizeStep : 0;
  const dashedStart = r.pick([false, true]);
  const frame = (row: number, col: number): ArcFigure => ({
    kind: "cornerArc",
    corner: (start + col * horizontal + row * vertical) % 4,
    size: (sizeStart + col * sizeStep + row * sizeDown) % 3,
    dashed: difficulty === 4 && dashedStart !== ((row + col) % 2 === 1),
  });
  const answer = frame(2, 2);
  const alternatives = [{ ...answer, size: (answer.size + 1) % 3 }];
  const wrongCorners = (difficulty === 4 ? [1, 3] : [1, 2, 3])
    .map((offset) => ({ ...answer, corner: (answer.corner + offset) % 4 }));
  if (difficulty === 4) alternatives.push({ ...answer, dashed: !answer.dashed });
  const rotation = (step: number) => ["gar nicht", "90° im Uhrzeigersinn", "180°", "90° gegen den Uhrzeigersinn"][step];
  const sizeNote = difficulty >= 3
    ? " Die Bogengröße durchläuft waagerecht und senkrecht drei Größen in entgegengesetzter Reihenfolge."
    : difficulty === 2 ? " Die Bogengröße durchläuft von links nach rechts drei Größen und bleibt spaltenweise gleich." : " Die Bogengröße bleibt gleich.";
  return {
    prompt: "Which tile completes the matrix?",
    stimulus: { kind: "figures", columns: 3, figures: [...Array.from({ length: 8 }, (_, i) => frame(Math.floor(i / 3), i % 3)), null] },
    correct: { figure: answer },
    wrong: [...wrongCorners, ...alternatives].map((figure) => ({ figure })),
    hint: "Vergleiche, in welcher Ecke der Bogen sitzt und wie er gezeichnet ist.",
    explanation: `Die Ecke dreht sich nach rechts um ${rotation(horizontal)} und nach unten um ${rotation(vertical)}.${sizeNote}${difficulty === 4 ? " Die Linienart wechselt nach jedem Schritt zwischen durchgezogen und gestrichelt." : ""}`,
  };
}

export function capsuleOdd(r: Random, difficulty: Difficulty): Draft {
  const innerShapes = ["circle", "diamond"] as const;
  const opposite = { circle: "diamond", diamond: "circle" } as const;
  const leftRule = r.pick([false, true]);
  const regular = innerShapes.flatMap((inner) => [false, true].map((pointsLeft): CapsuleFigure => {
    const outer = difficulty === 1 && pointsLeft ? inner : opposite[inner];
    const useInner = difficulty <= 2
      ? (inner === "circle") !== (pointsLeft === leftRule)
      : difficulty === 3 ? pointsLeft === leftRule : (inner === "circle") === (pointsLeft === leftRule);
    return { kind: "capsule", pointsLeft, inner, outer, fill: useInner ? "inner" : "outer" };
  }));
  const base = r.pick(regular);
  const odd: CapsuleFigure = difficulty === 1
    ? { ...base, fill: r.pick(["both", "neither"]) }
    : difficulty === 2
      ? { ...base, outer: base.inner }
      : { ...base, fill: base.fill === "inner" ? "outer" : "inner" };
  const explanations = {
    1: `Vier Figuren haben genau ein gefülltes Symbol. Beim Ausreißer sind ${odd.fill === "both" ? "beide Symbole gefüllt" : "beide Symbole offen"}.`,
    2: "Vier Figuren enthalten je einen Kreis und eine Raute. Beim Ausreißer haben Innen- und Außensymbol dieselbe Form.",
    3: `Zeigt die Spitze nach ${leftRule ? "links" : "rechts"}, ist das innere Symbol gefüllt. Zeigt sie zur anderen Seite, ist das äußere Symbol gefüllt. Nur der Ausreißer verletzt diese Regel.`,
    4: `Zeigt die Spitze nach ${leftRule ? "links" : "rechts"}, ist der Kreis gefüllt. Zeigt sie zur anderen Seite, ist die Raute gefüllt. Nur der Ausreißer verletzt diese Regel.`,
  };
  return {
    prompt: "Which figure does not belong with the others?",
    correct: { figure: odd },
    wrong: regular.map((figure) => ({ figure })),
    hint: "Vergleiche Form und Füllung der beiden Symbole sowie die Richtung der Spitze.",
    explanation: explanations[difficulty],
  };
}
