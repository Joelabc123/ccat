import type { AreaFigure, Difficulty } from "./catalog.ts";
import { numberChoices, text } from "./question-generation.ts";
import type { Draft, Random } from "./question-generation.ts";

function fraction(numerator: number, denominator: number, mixed = false) {
  let a = numerator;
  let b = denominator;
  while (b !== 0) [a, b] = [b, a % b];
  const whole = Math.floor(numerator / denominator);
  const remainder = numerator % denominator;
  if (remainder === 0) return String(whole);
  if (mixed && whole > 0) return `${whole} ${remainder / a}/${denominator / a}`;
  return `${numerator / a}/${denominator / a}`;
}

export function recipeScaling(r: Random, difficulty: Difficulty): Draft {
  const [food, ingredient] = r.pick([
    ["muffins", "oats"], ["waffles", "milk"], ["pancakes", "flour"], ["scones", "cream"], ["bread rolls", "water"],
  ]);
  const unitServings = r.pick([3, 4, 5, 6, 8]);
  const [source, target] = r.pick(difficulty === 1 ? [[1, 2], [1, 3], [2, 1], [3, 1]]
    : difficulty === 2 ? [[2, 3], [3, 2], [3, 4], [4, 3]]
      : [[3, 5], [5, 3], [4, 7], [5, 6], [7, 5], [6, 7]]);
  const denominator = r.pick(difficulty <= 2 ? [4, 6, 8] : [5, 6, 8, 12]);
  const unitAmount = difficulty === 4 ? r.integer(3, 7) : r.integer(1, 3);
  const original = source * unitAmount;
  const answer = target * unitAmount;
  const cups = (value: number) => `${fraction(value, denominator, true)} ${value <= denominator ? "cup" : "cups"}`;
  const errors = [...new Set([original, unitAmount, answer + 1, answer - 1, answer + denominator, answer + 2, answer + 3])]
    .filter((value) => value > 0 && value !== answer).slice(0, 4);
  return {
    prompt: `A recipe for ${source * unitServings} ${food} uses ${cups(original)} of ${ingredient}. How much ${ingredient} is needed to make ${target * unitServings} ${food} using the same recipe?`,
    correct: text(cups(answer)),
    wrong: errors.map((value) => text(cups(value))),
    hint: "Multipliziere die ursprüngliche Menge mit dem Verhältnis der neuen zur alten Stückzahl.",
    explanation: `Die Stückzahl wird mit ${target}/${source} multipliziert. Für die Zutat ergibt das ${fraction(original, denominator, true)} × ${target}/${source} = ${fraction(answer, denominator, true)} Tassen.`,
  };
}

export function mixedPriceChange(r: Random, difficulty: Difficulty): Draft {
  const product = r.pick(["desk lamp", "monitor", "office chair", "bicycle", "coffee machine", "printer"]);
  const initial = r.integer(2, 9) * (difficulty === 1 ? 20 : 100);
  const percent = r.pick(difficulty === 1 ? [10, 15, 20, 25] : [10, 15, 20, 25, 30]);
  const fixedPercent = r.pick([5, 10, 20, 35].filter((value) => value !== percent));
  const amount = initial * fixedPercent / 100;
  const percentSign = difficulty >= 2 ? r.pick([-1, 1]) : 1;
  const fixedSign = difficulty >= 2 ? r.pick([-1, 1]) : 1;
  const fixedFirst = difficulty >= 3 && (difficulty === 4 || r.pick([false, true]));
  const afterPercent = (price: number) => price * (100 + percent * percentSign) / 100;
  const end = fixedFirst ? afterPercent(initial + fixedSign * amount) : afterPercent(initial) + fixedSign * amount;
  const delta = Math.round((end - initial) * 10000 / initial) / 100;
  const direction = (sign: number) => sign > 0 ? "increased" : "decreased";
  const changeByRate = `${direction(percentSign)} by ${percent}%`;
  const changeByAmount = `${direction(fixedSign)} by $${amount}`;
  const [first, second] = fixedFirst ? [changeByAmount, changeByRate] : [changeByRate, changeByAmount];
  const reference = fixedFirst ? initial + fixedSign * amount : initial;
  const firstPrice = fixedFirst ? reference : afterPercent(initial);
  const label = (value: number) => value === 0 ? "No change" : `${Math.abs(value)}% ${value > 0 ? "increase" : "decrease"}`;
  return {
    prompt: `A ${product} initially cost $${initial}. Its price first ${first} and then ${second}. What was the overall percentage change from the original price?`,
    correct: text(label(delta)),
    wrong: numberChoices(r, delta, [
      [-delta, "Prüfe, ob der Endpreis über oder unter dem Anfangspreis liegt."],
      [percent * percentSign, "Hier fehlt die Änderung um den festen Betrag."],
      [fixedPercent * fixedSign, "Hier fehlt die prozentuale Änderung."],
      [percent * percentSign + fixedPercent * fixedSign, "Berechne den Prozentschritt mit dem Preis, der zu diesem Zeitpunkt gilt."],
    ], false).map((option) => ({ ...option, text: label(Number(option.text)) })),
    hint: "Berechne zuerst den Endpreis in der angegebenen Reihenfolge. Vergleiche ihn dann mit dem Anfangspreis.",
    explanation: `Der Preis ändert sich von $${initial} auf $${firstPrice} und dann auf $${end}. Die Änderung von $${Math.abs(end - initial)} entspricht ${Math.abs(delta)} % des Anfangspreises. ${delta === 0 ? "Der Preis bleibt insgesamt gleich." : `Insgesamt ${delta > 0 ? "steigt" : "sinkt"} der Preis.`}`,
  };
}

const unitCount = (mask: number) => [1, 2, 4, 8].filter((part) => (mask & part) !== 0).length;

export function shadedArea(r: Random, difficulty: Difficulty): Draft {
  const [columns, rows] = r.pick([
    [[2, 3], [3, 2], [3, 3]], [[3, 3], [4, 3], [3, 4]],
    [[4, 3], [3, 4], [4, 4]], [[4, 4], [5, 3], [3, 5], [5, 4]],
  ][difficulty - 1]);
  const flipX = r.pick([false, true]);
  const flipY = r.pick([false, true]);
  const half = (flipX ? 8 : 2) | (flipY ? 1 : 4);
  const boundary = r.integer(1, columns + rows - 3);
  const layout = r.pick(["wedge", "band", "patches"]);
  const masks = Array.from({ length: columns * rows }, (_, index) => {
    const x = index % columns;
    const y = Math.floor(index / columns);
    const diagonal = (flipX ? columns - 1 - x : x) + (flipY ? rows - 1 - y : y);
    if (layout === "wedge") return diagonal === boundary ? half : diagonal > boundary ? 15 : 0;
    if (layout === "band") return diagonal === boundary || diagonal === boundary + 1 ? (diagonal === boundary ? half : 15 ^ half) : 0;
    return r.pick([0, 0, half, 15 ^ half, 15, ...(difficulty >= 3 ? [1, 2, 4, 8] : [])]);
  });
  const [first, second, third] = r.shuffle(masks.map((_, index) => index));
  if (layout === "patches") {
    masks[first] = 15;
    masks[second] = half;
    masks[third] = 0;
  }
  if (difficulty >= 3) masks[r.pick([first, second])] = r.pick(difficulty === 4 ? [7, 11, 13, 14] : [1, 2, 4, 8]);
  const grid: AreaFigure = { kind: "areaGrid", columns, masks };
  const total = masks.length * 4;
  const covered = masks.reduce((sum, mask) => sum + unitCount(mask), 0);
  const askCovered = r.pick([true, false]);
  const answer = askCovered ? covered : total - covered;
  const candidates = [total - answer, ...[2, -2, 4, -4, 6, -6, 8, -8].map((delta) => answer + delta)];
  const wrong = [...new Set(candidates)].filter((value) => value > 0 && value < total && value !== answer).slice(0, 4);
  return {
    prompt: `What fraction of the grid is ${askCovered ? "shaded" : "unshaded"}?`,
    stimulus: { kind: "figures", columns: 1, figures: [grid] },
    correct: text(fraction(answer, total)),
    wrong: wrong.map((value) => text(fraction(value, total))),
    hint: "Zähle ganze Felder und fasse Teilflächen zu ganzen Feldern zusammen.",
    explanation: `Das Raster hat ${masks.length} gleich große Felder. In Viertelfeldern gezählt sind ${covered} von ${total} schattiert und ${total - covered} frei. Gesucht ist ${answer}/${total}, gekürzt ${fraction(answer, total)}.`,
  };
}

export function groupedNumbers(r: Random, difficulty: Difficulty): Draft {
  const divisor = r.pick(difficulty <= 2 ? [2, 3, 4] : [3, 4, 5]);
  const multiplier = r.pick([2, 3, 4].filter((value) => value !== divisor));
  const start = r.integer(6, 15);
  const step = r.integer(1, 4);
  const mode = r.pick(difficulty <= 2 ? ["linear"] : difficulty === 3 ? ["linear", "alternating"] : ["alternating", "growing"]);
  const direction = difficulty === 1 ? 1 : r.pick([-1, 1]);
  const base = (index: number) => {
    if (mode === "alternating") return start + direction * (index % 2 ? step + Math.floor(index / 2) : -Math.floor(index / 2));
    if (mode === "growing") return start + index * (index + 1) / 2 * step;
    return start + direction * index * step;
  };
  const groups = mode === "linear" && difficulty <= 2 && direction === 1 ? 3 : 4;
  const shift = direction === -1 && mode === "linear" ? Math.max(0, 2 - base(groups)) : 0;
  const terms = Array.from({ length: groups + 1 }, (_, index) => {
    const middle = base(index) + shift;
    return [middle * divisor, middle, middle * multiplier];
  }).flat();
  const blank = groups * 3 + (difficulty === 1 ? 0 : r.integer(0, 2));
  const answer = terms[blank];
  const middles = Array.from({ length: groups + 1 }, (_, index) => base(index) + shift);
  return {
    prompt: `What number comes next? ${terms.slice(0, blank).join(", ")}, …`,
    correct: text(answer),
    wrong: numberChoices(r, answer, [
      [terms[blank - 1], "Die letzte sichtbare Zahl wird nicht einfach wiederholt."],
      [middles[groups], "Das ist der mittlere Wert der letzten Dreiergruppe."],
      [terms[groups * 3], "Das ist der erste Wert der letzten Dreiergruppe."],
      [terms[groups * 3 + 2], "Das ist der dritte Wert der letzten Dreiergruppe."],
    ]),
    hint: "Teile die Folge in Dreiergruppen. Vergleiche zunächst die Zahlen innerhalb einer Gruppe und dann die mittleren Zahlen untereinander.",
    explanation: `In jeder Dreiergruppe folgt auf die erste Zahl eine Division durch ${divisor}, dann eine Multiplikation mit ${multiplier}. Die mittleren Zahlen ${mode === "alternating" ? "bilden zwei abwechselnde Teilfolgen mit konstanten Schritten" : mode === "growing" ? "steigen mit jeweils größerem Abstand" : `ändern sich jeweils um ${direction * step}`}: ${middles.join(", ")}. Der nächste Wert ist ${answer}.`,
  };
}
