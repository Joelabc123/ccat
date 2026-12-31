import type { Difficulty, NumberGridFigure } from "./catalog.ts";
import { numberChoices, text } from "./question-generation.ts";
import type { Draft, Random } from "./question-generation.ts";

export function numberGridGap(r: Random, difficulty: Difficulty): Draft {
  const product = difficulty === 4 && r.pick([true, false]);
  const step = () => {
    if (product) return r.pick([2, 3, 4]);
    return r.integer(2, 7) * (difficulty >= 3 ? r.pick([-1, 1]) : 1);
  };
  const across = [step(), step()];
  const down = [step(), step()];
  if (difficulty === 1) {
    across[1] = across[0];
    down[1] = down[0];
  }
  const starts = r.shuffle(Array.from({ length: 10 }, (_, i) => i + (product ? 1 : difficulty >= 3 ? 10 : 2))).slice(0, 4);
  const values = Array.from({ length: 16 }, (_, index) => {
    const row = Math.floor(index / 4);
    const col = index % 4;
    const start = starts[row % 2 * 2 + col % 2];
    const x = across[col % 2];
    const y = down[row % 2];
    return product ? start * (col >= 2 ? x : 1) * (row >= 2 ? y : 1)
      : start + (col >= 2 ? x : 0) + (row >= 2 ? y : 0);
  });
  const quadrant = difficulty <= 2 ? 3 : r.integer(0, 3);
  const start = Math.floor(quadrant / 2) * 8 + quadrant % 2 * 2;
  const missing = [start, start + 1, start + 4, start + 5];
  const answer = missing.map((index) => values[index]);
  const patch = (values: number[]): { figure: NumberGridFigure } => ({ figure: { kind: "numberGrid", columns: 2, values } });
  const [a, b, c, d] = answer;
  const alternatives = [
    [b, a, d, c], [c, d, a, b], [a, c, b, d],
    ...r.shuffle([0, 1, 2, 3]).map((index) => answer.map((value, i) => i === index ? value + 1 : value)),
  ];
  const distinct = new Map(alternatives.map((option) => [option.join(","), option]));
  distinct.delete(answer.join(","));
  const notation = (value: number) => product ? `×${value}` : value > 0 ? `+${value}` : String(value);
  return {
    prompt: "Which 2 × 2 block completes the number grid?",
    stimulus: { kind: "figures", columns: 1, figures: [{ kind: "numberGrid", columns: 4, values: values.map((value, index) => missing.includes(index) ? null : value) }] },
    correct: patch(answer),
    wrong: [...distinct.values()].slice(0, 4).map(patch),
    hint: "Vergleiche jeweils Zahlen mit einem Feld Abstand. Prüfe getrennt die Schritte nach rechts und nach unten.",
    explanation: `Zwei Felder nach rechts ergeben in ungeraden und geraden Spalten die Schritte ${across.map(notation).join(" und ")}. Zwei Felder nach unten ergeben in ungeraden und geraden Zeilen ${down.map(notation).join(" und ")}. Für Schritte nach links oder oben kehrt sich die Rechnung um. Der fehlende Block lautet oben ${a}, ${b} und unten ${c}, ${d}.`,
  };
}

function dollarChoices(r: Random, answer: number, traps: [number, string][], cents = false) {
  const format = (value: number) => "$" + (cents ? (value / 100).toFixed(2) : value);
  return {
    correct: text(format(answer)),
    wrong: numberChoices(r, answer, traps).map((option) => ({ ...option, text: format(Number(option.text)) })),
  };
}

export function remainingShare(r: Random, difficulty: Difficulty): Draft {
  const project = r.pick(["a training room", "a delivery vehicle", "a new booking system", "a shared workshop", "a set of lab instruments"]);
  const [first, second, third] = r.shuffle(["Operations", "Finance", "Research"]);
  const givenShare = r.pick([
    [20, 25, 50], [15, 25, 35, 40], [17, 26, 32, 38], [12.5, 23.75, 27.5, 33.25, 37.5],
  ][difficulty - 1]);
  const otherShare = r.pick([
    [10, 20, 30], [15, 20, 30, 35], [19, 23, 24, 31], [18.75, 22.5, 31.25, 36.5],
  ][difficulty - 1]);
  const remainder = 100 - givenShare - otherShare;
  const perPercent = r.integer(3, 15) * (difficulty === 4 ? 4 : difficulty === 1 ? 10 : 5);
  const contribution = givenShare * perPercent;
  const total = 100 * perPercent;
  const answer = remainder * perPercent;
  return {
    prompt: `Three departments share the cost of ${project}. ${first} pays ${givenShare}% of the cost and contributes $${contribution}. ${second} pays ${otherShare}%. How many dollars does ${third} pay to cover the balance?`,
    ...dollarChoices(r, answer, [
      [contribution, "Das ist der bekannte Beitrag."],
      [otherShare * perPercent, "Das ist der Beitrag der zweiten genannten Abteilung."],
      [total - contribution, "Ziehe auch den Anteil der zweiten Abteilung ab."],
      [total, "Das sind die gesamten Kosten."],
    ]),
    hint: "Berechne zuerst, wie viel ein Prozent der Kosten entspricht. Bestimme dann den verbleibenden Prozentsatz.",
    explanation: `$${contribution} ÷ ${givenShare} = $${perPercent} pro Prozent. Übrig bleiben 100 − ${givenShare} − ${otherShare} = ${remainder} %. Das ergibt ${remainder} × $${perPercent} = $${answer}.`,
  };
}

export function monthlyFeeDifference(r: Random, difficulty: Difficulty): Draft {
  const threshold = r.integer(10, 20) * 100;
  const higherThreshold = threshold + r.integer(3, 6) * 100;
  const firstSalary = threshold - r.integer(1, 4) * 50;
  const secondSalary = difficulty >= 3 && r.pick([true, false]) ? threshold : threshold + r.integer(1, 4) * 50;
  const firstFee = r.pick(difficulty === 1 ? [100, 200, 300] : [125, 150, 175, 225, 250]);
  const secondFee = firstFee + r.pick(difficulty === 1 ? [100, 200] : [25, 50, 75, 100]);
  const thirdFee = secondFee + r.pick([25, 50, 75]);
  const firstMonths = r.integer(3, 8);
  const thirdMonths = difficulty === 4 ? r.integer(1, Math.min(3, 11 - firstMonths)) : 0;
  const secondMonths = 12 - firstMonths - thirdMonths;
  const firstCost = firstFee * firstMonths;
  const laterCost = secondFee * secondMonths + thirdFee * thirdMonths;
  const answer = Math.abs(laterCost - firstCost);
  const money = (cents: number) => (cents / 100).toFixed(2);
  const tiers = thirdMonths ? `$${money(firstFee)} below $${threshold}; $${money(secondFee)} from $${threshold} up to but excluding $${higherThreshold}; and $${money(thirdFee)} at $${higherThreshold} or above`
    : `$${money(firstFee)} below $${threshold} and $${money(secondFee)} at $${threshold} or above`;
  const periods = thirdMonths
    ? `After the first raise, the salary is $${secondSalary} for the next ${secondMonths} ${secondMonths === 1 ? "month" : "months"} and $${higherThreshold + 100} for the final ${thirdMonths} ${thirdMonths === 1 ? "month" : "months"}.`
    : `After the raise, the salary is $${secondSalary} for the remaining ${secondMonths} months.`;
  return {
    prompt: `A bank charges a monthly fee based on monthly salary: ${tiers}. A customer earns $${firstSalary} per month for the first ${firstMonths} months of the year. ${periods} What is the difference between the total fees before the ${thirdMonths ? "first " : ""}raise and the total fees after it?`,
    ...dollarChoices(r, answer, [
      [firstCost, "Das sind nur die Gebühren vor der Gehaltserhöhung."],
      [laterCost, "Das sind nur die Gebühren nach der Gehaltserhöhung."],
      [firstCost + laterCost, "Hier werden beide Beträge addiert."],
      [secondFee - firstFee, "Das ist nur die Differenz der Monatssätze."],
      [Math.abs(secondFee * (12 - firstMonths) - firstCost), "Berücksichtige die jeweils gültige Gebührenstufe."],
    ], true),
    hint: "Multipliziere jeden Monatssatz mit der Anzahl der Monate, in denen er galt. Vergleiche die Summen.",
    explanation: `Vor der ersten Erhöhung fallen ${firstMonths} × $${money(firstFee)} = $${money(firstCost)} an. Danach sind es ${secondMonths} × $${money(secondFee)}${thirdMonths ? ` + ${thirdMonths} × $${money(thirdFee)}` : ""} = $${money(laterCost)}. Der Unterschied beträgt $${money(answer)}.`,
  };
}

export function ageAcrossYears(r: Random, difficulty: Difficulty): Draft {
  const [older, younger] = r.shuffle(["Avery", "Elliot", "Jamie", "Kai", "Remy", "Sky"]);
  const multiplierLater = difficulty === 1 ? 2 : r.pick([2, 3]);
  const multiplierEarlier = multiplierLater + r.integer(1, difficulty <= 2 ? 2 : 3);
  const unit = r.integer(2, difficulty === 1 ? 6 : 8);
  const earlierYoung = unit * (multiplierLater - 1);
  const elapsed = unit * (multiplierEarlier - multiplierLater);
  const laterYoung = earlierYoung + elapsed;
  const past = difficulty >= 3 && (difficulty === 4 || r.pick([true, false]));
  const askOlder = difficulty <= 2 || r.pick([true, false]);
  const currentYoung = past ? laterYoung : earlierYoung;
  const currentOlder = past ? laterYoung * multiplierLater : earlierYoung * multiplierEarlier;
  const answer = askOlder ? currentOlder : currentYoung;
  const statements = past
    ? `${older} is ${multiplierLater} times as old as ${younger} now. ${elapsed} years ago, ${older} was ${multiplierEarlier} times as old as ${younger}.`
    : `${older} is ${multiplierEarlier} times as old as ${younger} now. In ${elapsed} years, ${older} will be ${multiplierLater} times as old as ${younger}.`;
  return {
    prompt: `${statements} How old is ${askOlder ? older : younger} now?`,
    correct: text(answer),
    wrong: numberChoices(r, answer, [
      [askOlder ? currentYoung : currentOlder, "Das ist das Alter der anderen Person."],
      [answer + (past ? -elapsed : elapsed), "Das ist das Alter zum anderen Zeitpunkt."],
      [elapsed, "Das ist der Abstand zwischen den Zeitpunkten."],
    ]),
    hint: "Beide werden in der gleichen Zeit gleich viele Jahre älter. Stelle die Rechnung für das jüngere Alter am früheren Zeitpunkt auf.",
    explanation: `Ist x das jüngere Alter zum früheren Zeitpunkt, gilt ${multiplierEarlier}x + ${elapsed} = ${multiplierLater}(x + ${elapsed}). Daraus folgt x = ${earlierYoung}. Heute ist ${younger} ${currentYoung} und ${older} ${currentOlder} Jahre alt.`,
  };
}
