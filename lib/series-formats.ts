import type { BeadFigure, BorderedMotifFigure, Difficulty } from "./catalog.ts";
import type { Draft, Random } from "./question-generation.ts";

const wrap = (value: number, size: number) => ((value % size) + size) % size;

export function beadRingGap(r: Random, difficulty: Difficulty): Draft {
  const beads = r.integer(difficulty === 1 ? 8 : 9, difficulty === 4 ? 12 : 10);
  const first = r.integer(0, beads - 1);
  const moveStart = difficulty >= 3 ? r.pick([-1, 0, 1]) : 0;
  const countStart = r.integer(1, beads - 6);
  const growing = difficulty === 1 || r.pick([true, false]);
  const pulse = difficulty >= 3 && r.pick([true, false]) ? r.shuffle([2, 3, 5]) : null;
  const bands = r.shuffle<BeadFigure["band"]>(["clear", "split", "solid"]);
  const arrowStart = r.integer(0, 3);
  const arrowStep = r.pick(difficulty >= 3 ? [1, -1, 2] : [1, -1]);
  const gap = r.pick([2, 3]);
  const frame = (i: number): BeadFigure => ({
    kind: "beadCycle", beads,
    start: wrap(first + i * moveStart, beads),
    open: pulse ? pulse[i % pulse.length] : countStart + (growing ? i : 5 - i),
    band: bands[i % bands.length],
    arrow: wrap(arrowStart + i * arrowStep, 4),
  });
  const correct = frame(gap);
  const wrong: BeadFigure[] = [
    { ...correct, arrow: wrap(correct.arrow + 1, 4) },
    { ...correct, band: bands[(gap + 1) % bands.length] },
    { ...correct, open: correct.open + 1 },
    { ...correct, start: wrap(correct.start + 1, beads) },
  ];
  const bandNames = { clear: "frei", split: "geteilt", solid: "durchgehend" };
  const turn = arrowStep === 2 ? "180°" : arrowStep === 1 ? "90° im Uhrzeigersinn" : "90° gegen den Uhrzeigersinn";
  return {
    prompt: "Which figure fills the gap in the bead-ring sequence?",
    stimulus: { kind: "figures", columns: 6, figures: Array.from({ length: 6 }, (_, index) => index === gap ? null : frame(index)) },
    correct: { figure: correct },
    wrong: wrong.map((figure) => ({ figure })),
    hint: "Vergleiche die offenen Perlen, den oberen Balken und den Pfeil getrennt.",
    explanation: `Die Zahl offener Perlen ${pulse ? `wiederholt ${pulse.join(", ")}` : `${growing ? "steigt" : "sinkt"} pro Bild um eins`}. Der offene Abschnitt ${moveStart === 0 ? "beginnt immer an derselben Stelle" : `wandert pro Bild eine Perle ${moveStart > 0 ? "im" : "gegen den"} Uhrzeigersinn`}. Der obere Balken wiederholt ${bands.map((band) => bandNames[band]).join(", ")}. Der Pfeil dreht sich pro Schritt um ${turn}.`,
  };
}

export function borderedMotifGap(r: Random, difficulty: Difficulty): Draft {
  const motif = r.pick(["crescent", "kite", "arch", "triangle", "bolt"] as const);
  const turnStart = r.integer(0, 3);
  const steps = r.pick(difficulty <= 2 ? [[1, 1], [-1, -1], [2, 2]]
    : [[1, 1], [-1, -1], [1, 2], [-1, 2], [1, -1]]);
  const frames = r.pick<BorderedMotifFigure["frame"][]>(difficulty === 1
    ? [["circle", "none"], ["none", "square"]]
    : [["circle", "circle", "none", "none"], ["square", "square", "none", "none"], ["circle", "none", "square"], ["square", "circle", "none"]]);
  const phase = r.integer(0, frames.length - 1);
  const edge = r.pick(["left", "top", "right", "bottom"] as const);
  const start = r.integer(1, 2);
  const growing = difficulty === 1 || r.pick([true, false]);
  const irregular = difficulty >= 3 && r.pick([true, false]);
  const gap = frames.length === 4 ? r.pick([1, 4]) : r.pick([2, 3]);
  const length = (i: number) => {
    const position = growing ? i : 5 - i;
    return start + (irregular ? 2 * Math.ceil(position / 2) - Math.floor(position / 2) : position);
  };
  const frame = (i: number): BorderedMotifFigure => ({
    kind: "borderedMotif", motif, edge,
    turn: wrap(turnStart + Math.ceil(i / 2) * steps[0] + Math.floor(i / 2) * steps[1], 4),
    frame: frames[(i + phase) % frames.length],
    bar: length(i),
  });
  const correct = frame(gap);
  const outlines = (["none", "circle", "square"] as const).filter((outline) => outline !== correct.frame);
  const wrong: BorderedMotifFigure[] = [
    { ...correct, turn: wrap(correct.turn + 1, 4) },
    { ...correct, frame: outlines[0] },
    { ...correct, bar: correct.bar + 1 },
    { ...correct, turn: wrap(correct.turn + 2, 4), frame: outlines[1] },
  ];
  const turn = (step: number) => step === 2 ? "180°" : step === 1 ? "90° im Uhrzeigersinn" : "90° gegen den Uhrzeigersinn";
  const names = { circle: "Kreis", square: "Quadrat", none: "kein Rahmen" };
  return {
    prompt: "Which figure fills the gap in the framed-motif sequence?",
    stimulus: { kind: "figures", columns: 6, figures: Array.from({ length: 6 }, (_, i) => i === gap ? null : frame(i)) },
    correct: { figure: correct },
    wrong: wrong.map((figure) => ({ figure })),
    hint: "Prüfe die Drehung des Motivs, den Rahmen und die Länge des Randbalkens einzeln.",
    explanation: `Das Motiv dreht sich ${steps[0] === steps[1] ? `in jedem Schritt um ${turn(steps[0])}` : `abwechselnd um ${turn(steps[0])} und ${turn(steps[1])}`}. Der Rahmen wiederholt ${Array.from({ length: frames.length }, (_, i) => names[frame(i).frame]).join(", ")}. Die Balkenlängen folgen der Reihe ${Array.from({ length: 6 }, (_, i) => length(i)).join(", ")}.`,
  };
}
