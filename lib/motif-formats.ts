import { motifs } from "./catalog.ts";
import type { BlockFigure, CompoundFigure, CornerTile, Difficulty, MotifTile, StripedFigure } from "./catalog.ts";
import { text } from "./question-generation.ts";
import type { Draft, Random } from "./question-generation.ts";

export function duplicateFigures(r: Random, difficulty: Difficulty): Draft {
  const count = r.integer(0, 4);
  const matches = new Set(r.shuffle([0, 1, 2, 3]).slice(0, count));
  const pairs = Array.from({ length: 4 }, (_, index) => {
    const width = r.integer(difficulty <= 2 ? 3 : 4, difficulty <= 2 ? 4 : 5);
    const height = r.integer(2, difficulty === 4 ? 4 : 3);
    const phase = r.integer(0, width - 1);
    const depths = Array.from({ length: width }, (_, col) => {
      const offset = (col + phase) % width;
      if (index === 0) return 1 + offset % height;
      if (index === 1) return offset === 0 || offset === width - 1 ? height : 1;
      if (index === 2) return r.integer(1, height);
      return offset < 2 ? height : r.integer(1, height - 1);
    });
    const left: BlockFigure = {
      kind: "blocks",
      stacks: depths.map((depth, col) => Array.from({ length: depth }, (_, level) => {
        if (difficulty === 1) return index % 2 === 0 ? "cube" : "cylinder";
        if (difficulty === 2 && level !== depth - 1) return "cube";
        return r.pick(col % 2 === 0 ? ["cube", "cube", "cylinder"] : ["cube", "cylinder", "cylinder"]);
      })),
    };
    if (matches.has(index)) return [left, left];
    const stacks = left.stacks.map((stack) => [...stack]);
    const stack = r.pick(stacks);
    if (difficulty === 1 || (difficulty === 2 && r.pick([true, false]))) {
      if (stack.length === 1 || (stack.length < height && r.pick([true, false]))) stack.push(stack.at(-1)!);
      else stack.pop();
    } else {
      const level = difficulty === 4 ? r.integer(0, stack.length - 1) : stack.length - 1;
      stack[level] = stack[level] === "cube" ? "cylinder" : "cube";
    }
    return [left, { kind: "blocks", stacks } satisfies BlockFigure];
  });
  const identical = [...matches].sort((a, b) => a - b).map((index) => index + 1);
  return {
    prompt: "How many of the four pairs are exact duplicates? Compare the two figures in each row.",
    stimulus: { kind: "figures", columns: 2, figures: pairs.flat() },
    correct: text(count),
    wrong: [0, 1, 2, 3, 4].filter((value) => value !== count).map((value) => text(value)),
    hint: "Vergleiche die Stapel von links nach rechts. Achte auf die Anzahl und Form der Bausteine.",
    explanation: count === 0 ? "Jedes Paar unterscheidet sich in mindestens einem Baustein."
      : `Identisch ${count === 1 ? "ist das Paar" : "sind die Paare"} in ${count === 1 ? "Zeile" : "den Zeilen"} ${identical.join(", ")}. Das ergibt ${count}.`,
  };
}

export function singleMotifMatrix(r: Random, difficulty: Difficulty): Draft {
  const pattern = r.pick(["rows", "columns", "cyclic"]);
  const names = r.shuffle(motifs).slice(0, 3);
  const offsets = r.shuffle([0, 1, 2]);
  const step = r.pick([1, 2]);
  const shapeLines = Array.from({ length: 3 }, (_, line) =>
    pattern === "cyclic" ? names.map((_, slot) => names[(offsets[line] + slot * step) % 3]) : r.shuffle(names));
  const shapeAxis = pattern === "columns" || (pattern === "cyclic" && r.pick([true, false]));
  const shadeAxis = r.pick([true, false]);
  const shadePattern = r.pick(difficulty === 1 ? ["count", "line"] : ["count", "line", "diagonal"]);
  const shades = r.shuffle(difficulty <= 2 ? [0, 2, r.pick([0, 2])] : r.pick([[0, 1, 2], [0, 2, 2], [1, 1, 2]]));
  const shadeLines = Array.from({ length: 3 }, () => r.shuffle(shades));
  const tiles = Array.from({ length: 9 }, (_, index): MotifTile => {
    const row = Math.floor(index / 3);
    const col = index % 3;
    const series = shadeAxis ? col : row;
    const slot = shadeAxis ? row : col;
    const shade = shadePattern === "count" ? shadeLines[series][slot]
      : shadePattern === "line" ? shades[series] : shades[(series + slot * step) % 3];
    return { kind: "motifTile", motif: shapeLines[shapeAxis ? col : row][shapeAxis ? row : col], shade };
  });
  const missing = difficulty === 1 ? 8 : r.integer(0, 8);
  const correct = tiles[missing];
  const palette = difficulty <= 2 ? [0, 2] : [0, 1, 2];
  const otherShapes = names.filter((name) => name !== correct.motif);
  const otherShades = palette.filter((shade) => shade !== correct.shade);
  const combined = otherShapes.flatMap((motif) => otherShades.map((shade): MotifTile => ({ kind: "motifTile", motif, shade })));
  const wrong = [
    { ...correct, motif: r.pick(otherShapes) },
    { ...correct, shade: r.pick(otherShades) },
    ...r.shuffle(combined).slice(0, 2),
  ];
  const shapeLine = shapeAxis ? "Spalte" : "Zeile";
  const fillLine = shadeAxis ? "Spalte" : "Zeile";
  const shadeNote = shadePattern === "line" ? `Innerhalb jeder ${fillLine} ist die Füllung gleich.`
    : `Jede ${fillLine} enthält dieselbe Kombination aus drei Füllungen.`;
  return {
    prompt: "Which symbol completes the matrix?",
    stimulus: { kind: "figures", columns: 3, figures: tiles.map((tile, index) => index === missing ? null : tile) },
    correct: { figure: correct },
    wrong: wrong.map((figure) => ({ figure })),
    hint: "Suche getrennt nach der fehlenden Silhouette und der passenden Füllung.",
    explanation: `Jedes der drei Motive kommt pro ${shapeLine} genau einmal vor. ${shadeNote} Im leeren Feld fehlt das Motiv „${correct.motif}“ mit ${["weißer", "grauer", "dunkler"][correct.shade]} Füllung.`,
  };
}

export function cornerTileSeries(r: Random, difficulty: Difficulty): Draft {
  const motif = r.pick(motifs);
  const start = r.integer(0, 3);
  const steps = r.pick(difficulty === 1 ? [[1, 1], [3, 3], [2, 2]] : [[1, 1], [3, 3], [1, 2], [3, 2], [1, 3]]);
  const sidePhase = r.integer(0, 1);
  const dashPhase = r.integer(0, 1);
  const backgroundPhase = r.integer(0, 1);
  const shadePhase = r.integer(0, 2);
  const backgroundPeriod = difficulty >= 3 ? r.pick([1, 2]) : 1;
  const lines = ["left-solid", "right-solid", "left-dashed", "right-dashed"] as const;
  const frame = (i: number): CornerTile => {
    const corner = (start + Math.ceil(i / 2) * steps[0] + Math.floor(i / 2) * steps[1]) % 4;
    const darkBackground = (backgroundPhase + Math.floor(i / backgroundPeriod)) % 2 !== 0;
    const side = (sidePhase + i) % 2;
    const dashed = difficulty === 1 ? 0 : (dashPhase + (difficulty === 4 ? Math.floor(i / 2) : i)) % 2;
    const shade = difficulty >= 3 ? (shadePhase + i) % 3 : darkBackground ? 0 : 2;
    return { kind: "cornerTile", corner, motif, shade, darkBackground, line: lines[side + 2 * dashed] };
  };
  const i = 5;
  const correct = frame(i);
  const wrong: CornerTile[] = [
    { ...correct, corner: (correct.corner + r.pick([1, 2, 3])) % 4 },
    { ...correct, darkBackground: !correct.darkBackground },
    { ...correct, line: lines[lines.indexOf(correct.line) ^ 1] },
    difficulty >= 3 ? { ...correct, shade: (correct.shade + 1) % 3 }
      : { ...correct, corner: (correct.corner + 2) % 4, darkBackground: !correct.darkBackground },
  ];
  const turn = (step: number) => step === 1 ? "90° im Uhrzeigersinn" : step === 2 ? "180°" : "90° gegen den Uhrzeigersinn";
  return {
    prompt: "Which figure comes next in the sequence with the side lines?",
    stimulus: { kind: "figures", columns: 6, figures: [...Array.from({ length: i }, (_, index) => frame(index)), null] },
    correct: { figure: correct },
    wrong: wrong.map((figure) => ({ figure })),
    hint: "Beobachte das Eckzeichen, den Hintergrund und die Linie neben dem Feld getrennt.",
    explanation: `Das Eckzeichen wandert ${steps[0] === steps[1] ? `pro Bild um ${turn(steps[0])}` : `abwechselnd um ${turn(steps[0])} und ${turn(steps[1])}`}. Der Hintergrund wechselt ${backgroundPeriod === 1 ? "bei jedem Bild" : "nach je zwei Bildern"}. Die Linie wechselt nach jedem Bild die Seite${difficulty === 1 ? "" : difficulty === 4 ? " und nach je zwei Bildern die Linienart" : " und die Linienart"}. ${difficulty >= 3 ? "Die Motivfüllung durchläuft Weiß, Grau und Dunkel." : "Die Motivfüllung wechselt mit dem Hintergrund."}`,
  };
}

export function compoundSeries(r: Random, difficulty: Difficulty): Draft {
  const [center, outer] = r.shuffle(motifs);
  const barStart = r.integer(0, 7);
  const offset = r.pick([2, 3, 4, 5, 6]);
  const step = r.pick(difficulty === 1 ? [-2, 2] : [-2, -1, 1, 2]);
  const mode = r.pick(difficulty === 1 ? ["together", "opposite"] : difficulty === 2 ? ["together", "opposite", "slower"] : ["opposite", "slower", "alternating"]);
  const barAdvance = (i: number) => step * i;
  const motifAdvance = (i: number) => {
    if (mode === "opposite") return -step * i;
    if (mode === "slower") return step * Math.floor(i / 2);
    if (mode === "alternating") return step * (Math.ceil(i / 2) - Math.floor(i / 2) * (difficulty === 4 ? 2 : 1));
    return barAdvance(i);
  };
  const frame = (i: number): CompoundFigure => ({
    kind: "compound", center, outer,
    barTurn: (barStart + barAdvance(i) + 32) % 8,
    motifTurn: (barStart + offset + motifAdvance(i) + 32) % 8,
  });
  const correct = frame(5);
  const direction = step > 0 ? "im" : "gegen den";
  return {
    prompt: "Which arrangement of the overlapping shapes comes next?",
    stimulus: { kind: "figures", columns: 6, figures: [...Array.from({ length: 5 }, (_, i) => frame(i)), null] },
    correct: { figure: correct },
    wrong: [[1, 0], [0, 1], [2, 0], [0, 2]].map(([bar, motif]) => ({
      figure: { ...correct, barTurn: (correct.barTurn + bar) % 8, motifTurn: (correct.motifTurn + motif) % 8 },
    })),
    hint: "Die Mitte bleibt fest. Verfolge, wie sich Balken und äußeres Motiv um die Mitte bewegen.",
    explanation: `Der Balken wandert pro Bild um ${Math.abs(step) * 45}° ${direction} Uhrzeigersinn. ${{
      together: "Das äußere Motiv dreht sich genauso mit.",
      opposite: "Das äußere Motiv dreht sich in gleichen Schritten in die Gegenrichtung.",
      slower: "Das äußere Motiv bleibt beim ersten Schritt stehen und dreht sich danach nur bei jedem zweiten Schritt mit.",
      alternating: `Das äußere Motiv macht abwechselnd einen Schritt wie der Balken und dann ${difficulty === 4 ? "zwei Schritte" : "einen Schritt"} in die Gegenrichtung.`,
    }[mode]}`,
  };
}

function stripeFeatures(lines: number[], [a, b]: number[]) {
  const count = lines.filter((line) => line > a && line < b).length;
  return {
    touch: lines.includes(a) || lines.includes(b),
    inside: a >= lines[0] && b <= lines.at(-1)!,
    separated: count > 0,
    lineCount: count,
  };
}

export function stripedOdd(r: Random, difficulty: Difficulty): Draft {
  const rule = r.pick<keyof ReturnType<typeof stripeFeatures>>(difficulty === 1 ? ["touch", "inside"]
    : difficulty === 2 ? ["touch", "inside", "separated"] : ["inside", "separated", "lineCount"]);
  const marker = r.pick(["ring", "diamond", "square"] as const);
  const vertical = r.shuffle([true, true, true, false, false]);
  const separation = r.pick(difficulty === 4 ? [2, 3] : [1, 2]);
  const anchors = r.shuffle([2, 3, 4, 5, 6]);
  const positions = Array.from({ length: 13 }, (_, i) => i + 1);
  const pairs = positions.flatMap((a) => positions.slice(a).map((b) => [a, b]));
  const fits = (lines: number[], pair: number[]) => stripeFeatures(lines, pair)[rule] === (rule === "lineCount" ? separation : true);
  const makeOptions = (shared?: { lines: number[]; regular: number[] }) => vertical.map((vertical, index): StripedFigure => {
    const start = r.integer(3, 4);
    const lines = shared?.lines ?? Array.from({ length: r.integer(4, 5) }, (_, i) => start + i * 2);
    const [a, b] = shared && index !== 0 ? shared.regular : r.pick(pairs.filter((pair) => fits(lines, pair) === (index !== 0)));
    return { kind: "stripedTile", vertical, lines, marker, markers: [[a, anchors[index]], [b, r.integer(9, 12)]] };
  });
  const consistent = (figures: StripedFigure[]) => {
    const values = figures.map((figure) => [
      figure.lines.length, ...Object.values(stripeFeatures(figure.lines, figure.markers.map(([cross]) => cross))),
    ]);
    return !values.slice(1).some((row, i) => {
      const remaining = values.filter((_, j) => j !== i + 1);
      return row.some((value, property) => value !== remaining[0][property]
        && remaining.every((other) => other[property] === remaining[0][property]));
    });
  };
  let figures = makeOptions();
  for (let attempt = 0; attempt < 8 && !consistent(figures); attempt++) figures = makeOptions();
  if (!consistent(figures)) {
    const lines = [3, 5, 7, 9, 11];
    figures = makeOptions({ lines, regular: r.pick(pairs.filter((pair) => fits(lines, pair))) });
  }
  const note = {
    touch: "Bei vier Figuren liegt mindestens ein Mittelpunkt genau auf einer Linie. Beim Ausreißer liegt keiner auf einer Linie.",
    inside: "Bei vier Figuren liegen beide Mittelpunkte zwischen den äußeren Linien oder direkt darauf. Beim Ausreißer liegt mindestens einer außerhalb.",
    separated: "Bei vier Figuren liegt mindestens eine Linie strikt zwischen den beiden Mittelpunkten. Beim Ausreißer verläuft keine Linie dazwischen.",
    lineCount: `Bei vier Figuren verlaufen genau ${separation} Linien strikt zwischen den Mittelpunkten. Beim Ausreißer ist die Anzahl anders.`,
  }[rule];
  return {
    prompt: "Which striped figure does not belong with the others?",
    correct: { figure: figures[0] },
    wrong: figures.slice(1).map((figure) => ({ figure })),
    hint: "Vergleiche die Lage der Mittelpunkte relativ zu den Linien. Die Richtung der Linien darf wechseln.",
    explanation: note,
    key: JSON.stringify(figures.map((figure) => JSON.stringify(figure)).sort()),
  };
}
