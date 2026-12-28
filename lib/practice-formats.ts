import type { Difficulty, Shape } from "./catalog.ts";
import { numberChoices, text } from "./question-generation.ts";
import type { Draft, Random } from "./question-generation.ts";

function decimalComparison(r: Random): Draft {
  const values = r.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 5).map((digit, index) => {
    const base = r.integer(11, 99) * 10 + digit;
    return base * [1, 1, 10, 100, 100][index];
  });
  const smallest = r.integer(0, 1) === 0;
  const answer = smallest ? Math.min(...values) : Math.max(...values);
  const decimal = (value: number) => String(value / 1e6);
  return {
    prompt: `Which decimal is ${smallest ? "smallest" : "largest"}?`,
    correct: text(decimal(answer)),
    wrong: values.filter((value) => value !== answer).map((value) => text(decimal(value))),
    hint: "Ergänze rechts Nullen, bis alle Zahlen gleich viele Nachkommastellen haben.",
    explanation: `Aufsteigend: ${values.sort((a, b) => a - b).map((value) => (value / 1e6).toFixed(6)).join(" < ")}. Gesucht ist ${decimal(answer)}.`,
  };
}

export function numberComparison(r: Random, difficulty: Difficulty): Draft {
  if (difficulty <= 2 && r.integer(0, 1) === 0) return decimalComparison(r);
  const scale = difficulty === 1 ? 10 : 1;
  const start = r.integer(difficulty === 4 ? 160 : 10, difficulty === 4 ? 880 : 900);
  const values = [start, ...r.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4).map((step) => start + step * scale)].sort((a, b) => a - b);
  const smallest = r.integer(0, 1) === 0;
  const index = smallest ? 0 : values.length - 1;
  const format = (value: number, position: number) => {
    if (difficulty >= 3 && position === 0) return `${value}/1000`;
    if (difficulty >= 3 && position === 2) return `${value / 10}%`;
    if (difficulty === 4 && position === 4) return `1 − ${1000 - value}/1000`;
    return String(value / 1000);
  };
  return {
    prompt: `Which value is ${smallest ? "smallest" : "largest"}?`,
    correct: text(format(values[index], index)),
    wrong: values.flatMap((value, i) => i === index ? [] : [text(format(value, i))]),
    hint: "Schreibe alle Werte mit derselben Einheit und vergleiche dann die Stellen von links nach rechts.",
    explanation: `In Tausendsteln lauten die Werte aufsteigend ${values.join(", ")}. Gesucht ist ${format(values[index], index)} = ${values[index] / 1000}.`,
    key: `${index}/${values.join(",")}`,
  };
}

export function combinations(r: Random, difficulty: Difficulty): Draft {
  const mains = r.integer(4, 7);
  const sides = r.integer(3, 6);
  const drinks = difficulty === 1 ? 1 : r.integer(2, 5);
  const desserts = r.integer(2, 4);
  const all = mains * sides * drinks * (difficulty >= 3 ? desserts : 1);
  const rules = [
    "",
    "",
    " One particular side is unavailable with one particular main.",
    " One particular side is unavailable with one particular main. Separately, one particular drink cannot be ordered with one particular dessert.",
  ];
  const firstBlocked = difficulty >= 3 ? drinks * desserts : 0;
  const secondBlocked = difficulty === 4 ? mains * sides : 0;
  const overlap = difficulty === 4 ? 1 : 0;
  const answer = all - firstBlocked - secondBlocked + overlap;
  return {
    prompt: `A lunch menu offers ${mains} mains and ${sides} sides${difficulty >= 2 ? `, plus ${drinks} drinks` : ""}${difficulty >= 3 ? ` and ${desserts} desserts` : ""}. Choose one from each category.${rules[difficulty - 1]} How many valid meals can be made?`,
    correct: text(answer),
    wrong: numberChoices(r, answer, [
      [mains + sides + (difficulty >= 2 ? drinks : 0) + (difficulty >= 3 ? desserts : 0), "Bei unabhängigen Auswahlen multipliziert man die Anzahlen."],
      [all, "Diese Zahl zählt auch die ausgeschlossenen Zusammenstellungen."],
      [all - firstBlocked - secondBlocked, "Eine Zusammenstellung verletzt beide Regeln und wurde doppelt abgezogen."],
      [all - secondBlocked, "Damit fehlt der Ausschluss für Hauptgericht und Beilage."],
    ]),
    hint: "Zähle alle Zusammenstellungen. Ziehe gesperrte Kombinationen ab und achte auf mögliche Überschneidungen.",
    explanation: `Ohne Einschränkungen gibt es ${all} Kombinationen.${difficulty >= 3 ? ` Ungültig sind ${firstBlocked} Kombinationen aus der ersten Regel${difficulty === 4 ? ` und ${secondBlocked} aus der zweiten. Eine Kombination wird dabei doppelt gezählt, also ${all} − ${firstBlocked} − ${secondBlocked} + 1 = ${answer}` : `, also ${all} − ${firstBlocked} = ${answer}`}.` : ""}`,
  };
}

export function grouping(r: Random, difficulty: Difficulty): Draft {
  const [a, b, c, d, e] = r.shuffle(["atlas", "brush", "clip", "disk", "eraser", "file", "glove", "hook", "ink pad", "jar"]);
  const descending = r.integer(0, 1) === 0;
  const before = descending ? "higher-numbered than" : "lower-numbered than";
  const after = descending ? "lower-numbered than" : "higher-numbered than";
  let rules: string;
  let order: string[];
  let target: string;
  if (difficulty === 4) {
    rules = `The ${a} is in an end locker. The locker number of the ${b} is exactly two ${descending ? "less" : "greater"} than that of the ${a}. The ${c} is next to the ${b} and ${before} the ${d}. The ${e} is ${after} the ${b} but ${before} the ${d}.`;
    order = [a, c, b, e, d];
    target = r.pick([c, d, e]);
  } else if (difficulty === 3) {
    rules = `The ${a} is in an end locker, and the locker number of the ${b} is exactly two ${descending ? "less" : "greater"} than that of the ${a}. The ${c} is ${before} the ${b}, and the ${d} is ${before} the ${e}.`;
    order = [a, c, b, d, e];
    target = r.pick([c, d, e]);
  } else {
    const anchor = difficulty === 1 ? `locker ${descending ? 5 : 1}` : "an end locker";
    rules = `The ${a} is in ${anchor}. The ${b} is immediately ${after} the ${a}. The ${c} is ${before} the ${d}, which is ${before} the ${e}.`;
    order = [a, b, c, d, e];
    target = r.pick([c, d, e]);
  }
  if (descending) order.reverse();
  const answer = order.indexOf(target) + 1;
  return {
    prompt: `Place one item in each of five lockers numbered 1 to 5: ${[a, b, c, d, e].sort().join(", ")}. ${rules} Which locker holds the ${target}?`,
    correct: text(answer), wrong: [1, 2, 3, 4, 5].filter((value) => value !== answer).map((value) => text(value)),
    hint: "Beginne mit den äußersten Plätzen. Trage feste Abstände ein und prüfe dann die Nachbarschaften.",
    explanation: `${difficulty === 4 ? `Der Abstand zwingt „${a}“ in Fach ${descending ? 5 : 1} und „${b}“ in Fach 3. Danach legen die Hinweise zu „${e}“ und „${d}“ beide verbleibenden Plätze auf ihrer Seite fest. ` : ""}Von Fach 1 bis 5 lautet die Belegung: ${order.join(", ")}. „${target}“ gehört in Fach ${answer}.`,
  };
}

const analogyRelations = [
  { rule: "A shorter text that uses selected words from the source", pairs: [["excerpt", "novel"], ["quotation", "speech"], ["passage", "essay"], ["stanza", "poem"]] },
  { rule: "A person who checks another person's work or records", pairs: [["auditor", "accounts"], ["examiner", "test script"], ["proofreader", "manuscript"], ["inspector", "building"]] },
  { rule: "An instrument and the quantity it measures", pairs: [["barometer", "pressure"], ["odometer", "distance"], ["thermometer", "temperature"], ["anemometer", "wind speed"]] },
  { rule: "An object and the material it was made from", pairs: [["window", "glass"], ["tile", "ceramic"], ["cork stopper", "cork"], ["leather belt", "leather"]] },
  { rule: "A conventional symbol and what it represents", pairs: [["flag", "nation"], ["signature", "approval"], ["skull and crossbones", "poison"], ["treble clef", "pitch range"]] },
] as const;

export function pairedAnalogy(r: Random, reverseTrap = false): Draft {
  const [relation, ...others] = r.shuffle(analogyRelations);
  const [given, answer] = r.shuffle<readonly [string, string]>(relation.pairs);
  const pair = ([first, second]: readonly [string, string]) => `${first} → ${second}`;
  const distractors = others.map(({ pairs }) => pair(r.pick<readonly [string, string]>(pairs)));
  if (reverseTrap) distractors[0] = pair([answer[1], answer[0]]);
  return {
    prompt: `Which pair has the same relationship as “${pair(given)}”?`,
    correct: text(pair(answer)),
    wrong: distractors.map((choice) => text(choice)),
    hint: "Beschreibe die Beziehung in der angegebenen Richtung. Wende dieselbe Beschreibung auf jede Option an.",
    explanation: `${relation.rule}: “${pair(given)}” and “${pair(answer)}”.`,
    key: [pair(given), pair(answer), reverseTrap].join("/"),
  };
}

export function percentOf(r: Random): Draft {
  const percent = r.pick([15, 20, 25, 30, 40, 60, 75, 80]);
  const units = r.integer(2, 14);
  const value = units * percent;
  const answer = units * 100;
  return {
    prompt: `${value} is ${percent}% of what number?`,
    correct: text(answer), wrong: numberChoices(r, answer, [[value, "Das ist der Teilwert."], [units, "Das entspricht nur einem Prozent."]]),
    hint: "Ermittle zuerst den Wert für 1 Prozent und rechne dann auf 100 Prozent hoch.",
    explanation: `${value} ÷ ${percent} = ${units} pro Prozent. Der Grundwert ist ${units} × 100 = ${answer}.`,
  };
}

export function squaredSequence(r: Random): Draft {
  const start = r.integer(2, 9);
  const step = r.integer(1, 5);
  const offset = r.integer(0, 9);
  const terms = Array.from({ length: 5 }, (_, i) => (start + i * step) ** 2 + offset);
  const blank = r.integer(1, 3);
  const answer = terms[blank];
  return {
    prompt: `Which number fills the gap? ${terms.map((value, i) => i === blank ? "?" : value).join(", ")}`,
    correct: text(answer), wrong: numberChoices(r, answer, [[terms[blank - 1] + step, "Hier wächst die Basis des Quadrats, nicht direkt der Folgewert."]]),
    hint: "Prüfe, wie sich die Abstände zwischen den Zahlen verändern.",
    explanation: `Quadriere die Zahlen ${Array.from({ length: 5 }, (_, i) => start + i * step).join(", ")}${offset ? ` und addiere jeweils ${offset}` : ""}. Es fehlt ${answer}.`,
  };
}

export function shapeSeries(r: Random): Draft {
  const [answer, ...shown] = r.shuffle(["square", "diamond", "rectangle", "parallelogram"] as const);
  const inner = r.pick(["circle", "hexagon"] as const);
  const nested = (outer: Shape) => ({ outer, inner });
  return {
    prompt: "Which design has an outer shape that continues the sequence?",
    stimulus: { kind: "figures", columns: 4, figures: [...shown.map(nested), null] },
    correct: { figure: nested(answer) },
    wrong: (["circle", "triangle", "pentagon", "hexagon"] as const).map((outer) => ({ figure: nested(outer) })),
    hint: "Zähle die Ecken der äußeren Formen.",
    explanation: "Die Außenformen haben jeweils vier Ecken. Unter den Antwortmöglichkeiten gilt das nur für die richtige Figur.",
  };
}
