import { difficultyLevels, families, familyKeys, shapes } from "./catalog.ts";
import type { Area, Difficulty, Family, Question, Shape } from "./catalog.ts";
import { analogies, antonyms, completions, synonyms, verbWords, vocabularyItems, wordGroups } from "./verbal.ts";
import { figure, numberChoices, optionKey, text } from "./question-generation.ts";
import type { Draft, Option, Random } from "./question-generation.ts";
import { extraHard } from "./extra-hard.ts";
import { combinations, grouping, numberComparison, pairedAnalogy, percentOf, shapeSeries, squaredSequence } from "./practice-formats.ts";

import { doubleCompletion } from "./extra-hard-verbal.ts";
import { accessRule, ageChain, alternatingSteps, averageBeforeDiscount, averageBounds, groupedLetters, hourlyRevenue, matchingRows, percentAge, productProfit, wholePackages } from "./reference-formats.ts";
import { capsuleOdd, cornerArcMatrix, railSeries, sectorSeries, shadedOdd, symbolMatrix } from "./spatial-formats.ts";

import { groupedNumbers, mixedPriceChange, recipeScaling, shadedArea } from "./quantitative-formats.ts";
import { compoundSeries, cornerTileSeries, duplicateFigures, singleMotifMatrix, stripedOdd } from "./motif-formats.ts";

import { ageAcrossYears, monthlyFeeDifference, numberGridGap, remainingShare } from "./problem-formats.ts";
import { orderNames, queueOrdering } from "./queue-format.ts";
import { beadRingGap, borderedMotifGap } from "./series-formats.ts";

export { randomSource } from "./question-generation.ts";

type StandardDifficulty = Exclude<Difficulty, 4>;
type Generator = (rng: Random, difficulty: StandardDifficulty) => Draft;

function vocab(random: Random, opposite: boolean, difficulty: Difficulty): Draft {
  const instruction = opposite ? "Choose the word most nearly opposite to" : "Choose the word closest in meaning to";
  const hint = opposite ? "Formuliere zuerst, was das Wort bedeutet. Suche dann den Gegenpol." : "Suche nach demselben Sinn, nicht nach einem bloß verwandten Wort.";
  if (difficulty === 3 || (difficulty === 2 && random.integer(0, 1) === 0)) {
    const item = random.pick(vocabularyItems[opposite ? "antonym" : "synonym"]);
    return {
      prompt: `${instruction} “${item.word}”.`,
      correct: text(item.answer),
      wrong: item.distractors.map((option) => text(option)),
      hint,
      explanation: item.explanation,
      key: item.word,
    };
  }
  const pairs: readonly (readonly [string, string])[] = opposite ? antonyms : synonyms;
  const pair = random.pick(pairs);
  const [word, answer] = opposite && random.integer(0, 1) ? [pair[1], pair[0]] : pair;
  const candidates = new Set(pairs.flat().filter((entry) => entry !== word && entry !== answer && verbWords.has(entry) === verbWords.has(word) && (entry !== "gift" && entry !== "present" || word === "gift")));
  return {
    prompt: `${instruction} “${word}”.`,
    correct: text(answer),
    wrong: random.shuffle([...candidates]).slice(0, 4).map((word) => text(word)),
    hint,
    explanation: `„${answer}“ ist hier ${opposite ? "das Gegenwort" : "die bedeutungsähnlichste Option"} zu „${word}“.`,
    key: word,
  };
}

const generate: Record<Family, Generator> = {
  antonym: (r, d) => vocab(r, true, d),
  synonym: (r, d) => vocab(r, false, d),
  analogy: (r, d) => {
    if (d >= 2 && r.integer(0, 2) === 0) return pairedAnalogy(r);
    const group = d === 1 ? r.pick([analogies[0], analogies[2], analogies[4], analogies[7]]) : r.pick(analogies);
    const [first, second, ...rest] = r.shuffle<readonly [string, string]>(group.pairs);
    return {
      prompt: `${first[0]} is to ${first[1]} as ${second[0]} is to what?`,
      correct: text(second[1]), wrong: rest.slice(0, 4).map((pair) => text(pair[1])),
      hint: "Beschreibe die Beziehung des ersten Paars in einem kurzen Satz.",
      explanation: `${group.rule}. The corresponding pair is ${second[0]} and ${second[1]}.`,
      key: [...[first[0], second[0]]].sort().join("/"),
    };
  },
  completion: (r, d) => {
    if (d === 3 && r.integer(0, 2) === 0) return doubleCompletion(r);
    const midpoint = completions.length / 2;
    const pool = d === 2 ? completions : d === 1 ? completions.slice(0, midpoint) : completions.slice(midpoint);
    const [prompt, correct, ...wrong] = r.pick(pool);
    return {
      prompt, correct: text(correct), wrong: wrong.map((word) => text(word)),
      hint: "Achte auf den Zusammenhang zwischen den Satzteilen. Welches Wort passt zur beschriebenen Situation?",
      explanation: `Vollständig lautet der Satz: “${prompt.replace("____", correct)}”`,
      key: prompt,
    };
  },
  comparison: (r, d) => {
    if (d >= 2 && r.integer(0, 1) === 0) return matchingRows(r);
    const alphabet = Array.from("ABCDEFGHJKLMNPQRSTUVWXYZ23456789");
    const code = Array.from({ length: d + 4 }, () => r.pick(alphabet));
    const set = new Set<string>();
    for (const index of r.shuffle(code.map((_, index) => index)).slice(0, 4)) {
      const copy = [...code];
      copy[index] = r.pick(alphabet.filter((letter) => letter !== copy[index]));
      set.add(copy.join(""));
    }
    return {
      prompt: `Which code matches “${code.join("")}” exactly?`,
      correct: text(code.join("")), wrong: [...set].map((value) => text(value)),
      hint: "Vergleiche den Code in kurzen Blöcken von links nach rechts.",
      explanation: `Nur „${code.join("")}“ stimmt an jeder Position überein. Jede andere Option verändert genau ein Zeichen.`,
      key: code.join(""),
    };
  },
  wordOdd: (r) => {
    const [group, other] = r.shuffle(wordGroups);
    const members = r.shuffle(group.slice(1)).slice(0, 4);
    const odd = r.pick(other.slice(1));
    return {
      prompt: "Which word does not belong with the others?",
      correct: text(odd), wrong: members.map((word) => text(word)),
      hint: "Suche eine Kategorie, die vier Optionen gemeinsam haben.",
      explanation: `Vier Wörter gehören zur Kategorie „${group[0]}“. „${odd}“ gehört zu „${other[0]}“.`,
      key: [odd, ...members].sort().join("/"),
    };
  },
  arithmetic: (r, d) => {
    const a = r.integer(3, 11 + d * 2);
    const b = r.integer(2, 5 + d);
    const c = r.integer(3, 13);
    if (r.integer(0, 1)) {
      const total = a * b + c;
      return {
        prompt: `What value of x satisfies ${b}x + ${c} = ${total}?`, correct: text(a),
        wrong: numberChoices(r, a, [[a * b, "Nach dem Subtrahieren noch durch den Faktor teilen."], [a + c, "Den Summanden auf beiden Seiten abziehen."]]),
        hint: "Entferne zuerst den Summanden neben x.", explanation: `(${total} − ${c}) ÷ ${b} = ${a}.`,
      };
    }
    if (d >= 2 && r.integer(0, 1)) {
      const denominator = r.pick([2, 4, 5, 8, 10, 20]);
      const numerator = r.integer(1, denominator - 1);
      const total = denominator * a;
      const result = numerator * a + c;
      return {
        prompt: `What is ${numerator}/${denominator} of ${total}, plus ${c}?`,
        correct: text(result), wrong: numberChoices(r, result, [[numerator * a, "Zum Teilwert noch die angegebene Zahl addieren."], [a + c, "Das Ergebnis der Division noch mit dem Zähler multiplizieren."]]),
        hint: "Teile die Ausgangszahl zuerst durch den Nenner.",
        explanation: `${total} ÷ ${denominator} × ${numerator} + ${c} = ${result}.`,
      };
    }
    const result = a + b * c;
    return {
      prompt: `What is ${a} + ${b} × ${c}?`, correct: text(result),
      wrong: numberChoices(r, result, [[(a + b) * c, "Multiplikation kommt vor Addition."], [a + b + c, "Die beiden letzten Zahlen werden multipliziert."]]),
      hint: "Punkt vor Strich.", explanation: `Rechne erst ${b} × ${c}, dann addiere ${a}. Das ergibt ${result}.`,
    };
  },
  numberComparison,
  ratio: (r, d) => {
    const format = r.integer(0, 4);
    if (format === 0) return percentOf(r);
    if (format === 1 && d >= 2) return averageBeforeDiscount(r);
    if (d === 3 || (d === 2 && r.integer(0, 3) === 0)) {
      const percent = r.pick([10, 20, 25, 40]);
      const original = r.integer(4, 17) * 20;
      const reduced = original * (100 - percent) / 100;
      const discount = original - reduced;
      const reapplied = reduced * (100 + percent) / 100;
      const traps: [number, string][] = [
        [reduced, "Das ist der Preis nach dem Rabatt."],
        [reduced + percent, "Ein Prozentsatz ist kein fester Geldbetrag."],
        [original + discount, "Der ursprüngliche Preis enthält schon den vollständigen Betrag vor dem Rabatt."],
        [reduced - discount, "Du suchst den höheren Preis vor dem Rabatt."],
      ];
      if (Number.isInteger(reapplied)) traps.unshift([reapplied, "Ein Aufschlag um denselben Prozentsatz bezieht sich auf den kleineren Preis."]);
      return {
        prompt: `After a ${percent}% discount, an item costs $${reduced}. What was its original price?`,
        correct: text(original), wrong: numberChoices(r, original, traps),
        hint: "Der Angebotspreis entspricht nur dem verbleibenden Prozentsatz des ursprünglichen Preises.",
        explanation: `$${reduced} entsprechen ${100 - percent} % des ursprünglichen Preises. ${reduced} ÷ ${100 - percent} × 100 = $${original}.`,
      };
    }
    if (r.integer(0, 1)) {
      const percent = r.pick(d === 1 ? [10, 20, 25, 50] : [5, 15, 20, 25, 35, 40, 60, 75]);
      const price = r.integer(4, 10 + d * 3) * 20;
      const discount = price * percent / 100;
      const answer = price - discount;
      return {
        prompt: `An item costs $${price}. What is its sale price after a ${percent}% discount?`,
        correct: text(answer), wrong: numberChoices(r, answer, [[discount, "Das ist der Rabattbetrag. Gefragt ist der Preis danach."], [price + discount, "Ein Rabatt verkleinert den ursprünglichen Preis."], [price - percent, "Prozent ist ein Anteil und kein Geldbetrag."]]),
        hint: "Bestimme den Rabatt aus dem ursprünglichen Preis und ziehe ihn dann ab.",
        explanation: `Der Rabatt beträgt $${discount}. Nach dem Abzug bleiben $${answer}.`,
      };
    }
    const blue = r.integer(2, 6);
    const green = blue + r.integer(1, 5);
    const units = r.integer(3, 11 + d);
    const total = (blue + green) * units;
    return {
      prompt: `A box contains blue and green cards in the ratio ${blue} to ${green}. If it holds ${total} cards, how many are blue?`,
      correct: text(blue * units), wrong: numberChoices(r, blue * units, [[green * units, "Das ist die Zahl der grünen Karten."], [units, "Das ist der Wert eines Anteils."]]),
      hint: "Addiere die beiden Teile des Verhältnisses und berechne den Wert eines Teils.",
      explanation: `${total} ÷ (${blue} + ${green}) = ${units}. Für Blau sind es ${blue} × ${units} = ${blue * units} Karten.`,
    };
  },
  wordProblem: (r, d) => {
    const variants = d === 1 ? [wholePackages, ageChain] : [wholePackages, ageChain, percentAge, averageBounds, hourlyRevenue];
    if (r.integer(0, 1) === 0) return r.pick(variants)(r);
    const a = r.integer(3, 11 + d);
    const b = r.integer(2, 6 + d);
    const variant = r.integer(0, 5);
    if (variant === 0) {
      const average = a + b + 8;
      const one = average - a;
      const two = average + b;
      const third = average + a - b;
      return {
        prompt: `Three articles average ${average} pages. Two are ${one} and ${two} pages long. How many pages is the third?`,
        correct: text(third), wrong: numberChoices(r, third, [[average, "Der Durchschnitt ist nicht zwingend der dritte Wert."], [one + two, "Gesucht ist die dritte Länge, nicht die Summe der bekannten Werte."]]),
        hint: "Berechne zuerst die Gesamtzahl an Seiten.", explanation: `3 × ${average} − ${one} − ${two} = ${third}.`,
      };
    }
    if (variant === 1) {
      const speed = a * 5;
      return {
        prompt: `A cyclist travels at ${speed} kilometers per hour. How many hours does a ${speed * b}-kilometer trip take at that speed?`,
        correct: text(b), wrong: numberChoices(r, b, [[speed, "Das ist die Geschwindigkeit."], [speed * b, "Das ist die Entfernung."]]),
        hint: "Teile die Strecke durch die Geschwindigkeit.", explanation: `${speed * b} km ÷ ${speed} km/h = ${b} h.`,
      };
    }
    if (variant === 2) {
      const rate = a + b;
      const hours = d + r.integer(2, 5);
      return {
        prompt: `One machine packs ${a} boxes per hour and a second packs ${b} per hour. How many boxes do they pack together in ${hours} hours?`,
        correct: text(rate * hours), wrong: numberChoices(r, rate * hours, [[a * hours, "Die Leistung der zweiten Maschine fehlt."], [rate, "Das ist die gemeinsame Leistung für eine Stunde."]]),
        hint: "Addiere die beiden Leistungen pro Stunde.", explanation: `(${a} + ${b}) × ${hours} = ${rate * hours} Kartons.`,
      };
    }
    if (variant === 4) {
      const start = a * 5;
      const fee = b * 3;
      const days = r.integer(2, 8);
      const total = start + fee * days;
      return {
        prompt: `A bike rental costs $${start} upfront plus $${fee} per day. If the total bill was $${total}, for how many days was the bike rented?`,
        correct: text(days), wrong: numberChoices(r, days, [[fee, "Das ist der Tagespreis."], [total - start, "Teile den Betrag nach Abzug der Grundgebühr noch durch den Tagespreis."]]),
        hint: "Zieh zuerst die einmalige Grundgebühr ab.",
        explanation: `(${total} − ${start}) ÷ ${fee} = ${days} Tage.`,
      };
    }
    if (variant === 5) {
      const difference = b * 2;
      const total = a * 2 + difference;
      return {
        prompt: `Two shelves hold ${total} books in total. The upper shelf holds ${difference} more books than the lower shelf. How many books are on the lower shelf?`,
        correct: text(a), wrong: numberChoices(r, a, [[total / 2, "Die Regale enthalten unterschiedlich viele Bücher."], [a + difference, "Das ist die Anzahl auf dem oberen Regal."]]),
        hint: "Zieh die zusätzlichen Bücher des oberen Regals von der Summe ab und teile den Rest gleichmäßig.",
        explanation: `(${total} − ${difference}) ÷ 2 = ${a} Bücher auf dem unteren Regal.`,
      };
    }
    const sold = r.integer(1, a - 1);
    return {
      prompt: `A store receives ${a} cartons with ${b} bottles each and sells the contents of ${sold} full cartons. How many bottles remain?`,
      correct: text((a - sold) * b), wrong: numberChoices(r, (a - sold) * b, [[sold * b, "Das ist die verkaufte Menge."], [a - sold, "Das sind Kartons, keine Flaschen."]]),
      hint: "Berechne erst die Zahl der verbleibenden Kartons.", explanation: `(${a} − ${sold}) × ${b} = ${(a - sold) * b} Flaschen.`,
    };
  },
  combinations,
  numberSeries: (r, d) => {
    if (d >= 2) {
      const format = r.integer(0, 5);
      if (format === 0) return squaredSequence(r);
      if (format === 1) return alternatingSteps(r);
    }
    const start = r.integer(2, 21);
    const step = r.integer(2, 9);
    const growth = r.integer(1, 3);
    const variant = d === 1 ? 0 : r.integer(0, d);
    const terms = [start];
    for (let i = 0; i < 6; i++) {
      const before = terms[i];
      if (variant === 1) terms.push(before * (growth + 1));
      else if (variant === 2) terms.push(before + step + i * growth);
      else if (variant === 3) terms.push(before + (i % 2 ? -growth : step));
      else terms.push(before + step);
    }
    const answer = terms[6];
    const rule = [`Addiere immer ${step}.`, `Multipliziere jeweils mit ${growth + 1}.`, `Die Differenzen starten bei ${step} und wachsen jeweils um ${growth}.`, `Addiere abwechselnd ${step} und ziehe ${growth} ab.`][variant];
    return {
      prompt: `What comes next?  ${terms.slice(0, 6).join(", ")}, …`,
      correct: text(answer), wrong: numberChoices(r, answer, [[terms[5], "Die Folge bleibt an dieser Stelle nicht stehen."]]),
      hint: "Prüfe zuerst Abstände und Faktoren. Vergleiche bei wechselnden Abständen jeden zweiten Schritt.",
      explanation: `${rule} Die nächste Zahl ist ${answer}.`,
    };
  },
  letterSeries: (r, d) => {
    if (r.integer(0, 2) === 0) return groupedLetters(r);
    const step = r.integer(1, 3);
    const other = d > 1 ? r.pick([1, 2, 3].filter((value) => value !== step)) : step;
    const direction = r.pick([-1, 1]);
    const start = direction === 1 ? r.integer(0, 25 - 3 * step - 3 * other) : r.integer(3 * step + 3 * other, 25);
    const terms = [start];
    for (let i = 0; i < 6; i++) terms.push(terms[i] + direction * (i % 2 ? other : step));
    const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const answer = letters[terms[6]];
    return {
      prompt: `What comes next?  ${terms.slice(0, 6).map((position) => letters[position]).join(", ")}, …`,
      correct: text(answer), wrong: r.shuffle([...letters].filter((value) => value !== answer)).slice(0, 4).map((value) => text(value)),
      hint: "Betrachte die Buchstaben als Positionen im Alphabet.",
      explanation: `Gehe im Alphabet ${direction === 1 ? "vorwärts" : "rückwärts"}. Die Schrittweite ist ${step === other ? step : `abwechselnd ${step} und ${other}`}. Der nächste Buchstabe ist ${answer}.`,
    };
  },
  data: (r, d) => {
    if (d >= 2 && r.integer(0, 2) === 0) return productProfit(r);
    const names = r.shuffle(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]).slice(0, 4);
    const values = r.shuffle(Array.from({ length: 19 }, (_, i) => (i + 2) * d)).slice(0, 4);
    const kind = r.pick(["table", "bars"] as const);
    const index = r.integer(1, 3);
    const [first, second] = [values[0], values[index]];
    const answer = Math.abs(first - second);
    return {
      prompt: `What is the difference between the number of tickets sold on ${names[0]} and ${names[index]}?`,
      stimulus: { kind, headers: ["Day", "Tickets sold"], rows: names.map((name, i) => [name, values[i]]) },
      correct: text(answer), wrong: numberChoices(r, answer, [[first + second, "Für einen Unterschied musst du subtrahieren."], [first, "Das ist nur einer der beiden Werte."], [second, "Das ist nur einer der beiden Werte."]]),
      hint: "Lies nur die zwei gefragten Tage ab.", explanation: `${Math.max(first, second)} − ${Math.min(first, second)} = ${answer} Tickets.`,
      key: JSON.stringify([names[0], names[index], ...values]),
    };
  },
  syllogism: (r, d) => r.integer(0, 1) === 0 ? accessRule(r) : syllogism(r, d),
  grouping,
  ordering: ordering,
  rotation: (r, d) => transformation(r, d, false),
  reflection: (r, d) => transformation(r, d, true),
  figureSeries: (r, d) => {
    if (r.integer(0, 1) === 0) return sectorSeries(r, d);
    if (d === 3 || (d === 2 && r.integer(0, 1) === 0)) return positionSeries(r);
    if (r.integer(0, 3) === 0) return shapeSeries(r);
    const ring = [0, 1, 2, 5, 8, 7, 6, 3];
    const step = r.pick([-3, -2, -1, 1, 2, 3]);
    const start = r.integer(0, 7);
    const seen = Array.from({ length: 6 }, (_, index) => ring[(start + index * step + 16) % 8]);
    return {
      prompt: "Which grid comes next in the figure sequence?",
      stimulus: { kind: "figures", columns: 6, figures: [...seen.slice(0, 5).map((cell) => ({ cells: [4, cell] })), null] },
      correct: figure([4, seen[5]]),
      wrong: r.shuffle(ring.filter((cell) => cell !== seen[5])).slice(0, 4).map((cell) => figure([4, cell])),
      hint: "Das mittlere Feld bleibt markiert. Verfolge das andere Feld am Rand.",
      explanation: `Die äußere Markierung wandert pro Bild ${Math.abs(step)} Feld${Math.abs(step) > 1 ? "er" : ""} ${step > 0 ? "im" : "gegen den"} Uhrzeigersinn.`,
    };
  },
  matrix: (r, d) => {
    if (r.integer(0, 1) === 0) return symbolMatrix(r, d);
    if (d === 3 || (d === 2 && r.integer(0, 1) === 0)) return positionMatrix(r);
    const cellOrder = r.shuffle(cells);
    const start = r.integer(1, 3);
    const columnStep = d === 1 ? 1 : r.pick([1, 2]);
    const rowStep = columnStep === 2 ? 1 : r.pick([1, 2]);
    const answer = start + 2 * columnStep + 2 * rowStep;
    const counts = Array.from({ length: 9 }, (_, i) => start + i % 3 * columnStep + Math.floor(i / 3) * rowStep);
    const gridWith = (count: number) => ({ cells: cellOrder.slice(0, count).sort((a, b) => a - b) });
    return {
      prompt: "Which grid completes the matrix?",
      stimulus: { kind: "figures", columns: 3, figures: [...counts.slice(0, 8).map(gridWith), null] },
      correct: { figure: gridWith(answer) }, wrong: r.shuffle(cells.map((cell) => cell + 1).filter((value) => value !== answer)).slice(0, 4).map((count) => ({ figure: gridWith(count) })),
      hint: "Zähle die Markierungen zeilen- und spaltenweise.",
      explanation: `Nach rechts kommen ${columnStep} und nach unten ${rowStep} Markierungen hinzu. Unten rechts sind es ${answer}.`,
    };
  },
  figureComparison: duplicateFigures,
  figureOdd: (r, d) => {
    if (r.integer(0, 1) === 0) return shadedOdd(r, d);
    const kinds = r.shuffle(shapes).slice(0, 4);
    const matching = d === 1 || (d === 2 && r.integer(0, 1) === 0);
    const offset = r.integer(1, kinds.length - 1);
    const odd = r.integer(0, kinds.length - 1);
    const nested = (outer: Shape, inner: Shape): Option => ({ figure: { outer, inner } });
    return {
      prompt: "Which design breaks the pattern?",
      correct: nested(kinds[odd], matching ? kinds[(odd + offset) % kinds.length] : kinds[odd]),
      wrong: kinds.map((kind, index) => nested(kind, matching ? kind : kinds[(index + offset) % kinds.length])),
      hint: "Vergleiche die äußere und die innere Form in jeder Option.",
      explanation: matching
        ? "Bei vier Optionen haben Außen- und Innenfigur dieselbe Form. Beim Ausreißer sind die beiden Formen verschieden."
        : "Bei vier Optionen unterscheiden sich die Außen- und die Innenform. Nur beim Ausreißer stimmen sie überein.",
    };
  },
};

const cells = Array.from({ length: 9 }, (_, i) => i);

const corners = [0, 2, 8, 6];
const edges = [1, 5, 7, 3];

function positionChoices(r: Random, corner: number, edge: number) {
  const [otherCorner, secondCorner] = r.shuffle(corners.filter((cell) => cell !== corner));
  const [otherEdge, secondEdge] = r.shuffle(edges.filter((cell) => cell !== edge));
  return {
    correct: figure([corner, edge]),
    wrong: [
      figure([corner, otherEdge]),
      figure([otherCorner, edge]),
      figure([secondCorner, otherEdge]),
      figure([otherCorner, secondEdge]),
    ],
  };
}

function positionSeries(r: Random): Draft {
  const [startCorner, startEdge] = [r.integer(0, 3), r.integer(0, 3)];
  const cornerStep = r.pick([1, 3]);
  const edgeStep = r.pick([2, 4 - cornerStep]);
  const frames = Array.from({ length: 6 }, (_, index) => {
    const corner = corners[(startCorner + index * cornerStep) % 4];
    const edge = edges[(startEdge + index * edgeStep) % 4];
    return { corner, edge };
  });
  const { corner, edge } = frames[5];
  return {
    prompt: "Which grid comes next in the figure sequence?",
    stimulus: { kind: "figures", columns: 6, figures: [...frames.slice(0, 5).map((frame) => figure([frame.corner, frame.edge]).figure), null] },
    ...positionChoices(r, corner, edge),
    hint: "Verfolge die Markierung in der Ecke und die Markierung an der Kante getrennt.",
    explanation: `Die Eckmarkierung wandert pro Bild eine Position ${cornerStep === 1 ? "im" : "gegen den"} Uhrzeigersinn. Die Kantenmarkierung ${edgeStep === 2 ? "springt jeweils auf die gegenüberliegende Kante" : `wandert pro Bild eine Position ${edgeStep === 1 ? "im" : "gegen den"} Uhrzeigersinn`}.`,
  };
}

function positionMatrix(r: Random): Draft {
  const [startCorner, startEdge] = [r.integer(0, 3), r.integer(0, 3)];
  const [cornerStep, edgeStep] = [r.pick([1, 2, 3]), r.pick([1, 2, 3])];
  const columnMovesCorner = r.integer(0, 1) === 0;
  const frames = Array.from({ length: 9 }, (_, index) => {
    const column = index % 3;
    const row = Math.floor(index / 3);
    const corner = corners[(startCorner + (columnMovesCorner ? column : row) * cornerStep) % 4];
    const edge = edges[(startEdge + (columnMovesCorner ? row : column) * edgeStep) % 4];
    return { corner, edge };
  });
  const { corner, edge } = frames[8];
  return {
    prompt: "Which grid completes the matrix?",
    stimulus: { kind: "figures", columns: 3, figures: [...frames.slice(0, 8).map((frame) => figure([frame.corner, frame.edge]).figure), null] },
    ...positionChoices(r, corner, edge),
    hint: "Prüfe für Eck- und Kantenmarkierung getrennt, in welcher Richtung sich ihre Position ändert.",
    explanation: columnMovesCorner
      ? "Die Ecke ändert sich nach rechts, die Kantenmitte nach unten. Übernimm unten rechts die Ecke aus dem Feld darüber und die Kantenmitte aus dem Feld links daneben."
      : "Die Ecke ändert sich nach unten, die Kantenmitte nach rechts. Übernimm unten rechts die Ecke aus dem Feld links daneben und die Kantenmitte aus dem Feld darüber.",
  };
}

function patterns(size: number) {
  return Array.from({ length: 512 }, (_, mask) => cells.filter((cell) => mask & (1 << cell))).filter((entry) => entry.length === size);
}

export function quarterTurn(points: number[]) {
  return points.map((point) => point % 3 * 3 + 2 - Math.floor(point / 3));
}

function mirror(points: number[]) {
  return points.map((point) => Math.floor(point / 3) * 3 + 2 - point % 3);
}

const shapeKey = (points: number[]) => [...points].sort((a, b) => a - b).join(",");

function rotations(points: number[]) {
  return [points, quarterTurn(points), quarterTurn(quarterTurn(points)), quarterTurn(quarterTurn(quarterTurn(points)))];
}

const shapePools = [3, 4, 5, 6].map((size) => {
  const all = patterns(size);
  const asymmetric = all.filter((points) => {
    const orbit = new Set(rotations(points).map(shapeKey));
    return orbit.size === 4 && !orbit.has(shapeKey(mirror(points)));
  });
  return { all, asymmetric };
});

function transformation(r: Random, d: Difficulty, reflect: boolean): Draft {
  const pool = shapePools[d - 1 + r.integer(0, 1)];
  const points = r.pick(pool.asymmetric);
  const orbit = rotations(points);
  const excluded = new Set(orbit.map(shapeKey));
  const answer = reflect ? mirror(points) : r.pick(orbit.slice(1));
  excluded.add(shapeKey(answer));
  const candidatePool = r.shuffle(pool.all.filter((candidate) => !excluded.has(shapeKey(candidate))));
  const distractor = reflect ? r.pick(orbit.slice(1)) : mirror(points);
  const options = [distractor, ...candidatePool.filter((entry) => shapeKey(entry) !== shapeKey(distractor)).slice(0, 3)];
  return {
    prompt: reflect ? "Which grid reflects the original across a vertical line through its center?" : "Which grid shows the original rotated in its plane?",
    stimulus: { kind: "figures", columns: 1, figures: [figure(points).figure] },
    correct: figure(answer), wrong: options.map((entry) => figure(entry)),
    hint: reflect ? "Links und rechts tauschen die Seite. Die Zeile bleibt gleich." : "Verfolge eine markierte Ecke oder Kante rund um das Zentrum.",
    explanation: reflect ? "Jede markierte Zelle wechselt in die gegenüberliegende Spalte derselben Zeile." : "Alle markierten Zellen müssen durch dieselbe Drehung um das Zentrum auf ihre neue Position gelangen.",
    key: [...excluded].filter((key) => key !== shapeKey(answer) || !reflect).sort()[0],
  };
}

type Claim = { quantifier: "All" | "No" | "Some"; subject: number; object: number };

function trueInWorld(claim: Claim, world: number) {
  const individuals = Array.from({ length: 8 }, (_, profile) => profile).filter((profile) => (world & (1 << profile)) && (profile & (1 << claim.subject)));
  if (claim.quantifier === "All") return individuals.every((profile) => profile & (1 << claim.object));
  if (claim.quantifier === "No") return individuals.every((profile) => !(profile & (1 << claim.object)));
  return individuals.some((profile) => profile & (1 << claim.object));
}

const labels = ["nors", "pelds", "vims", "taves", "drelks", "lurns", "marps", "sorps", "wexes", "zents", "kleps", "farns"];
const quantifiers = ["All", "No", "Some"] as const;
const claims: Claim[] = quantifiers.flatMap((quantifier) => [0, 1, 2].flatMap((subject) => [0, 1, 2].filter((object) => subject !== object).map((object) => ({ quantifier, subject, object }))));

function syllogism(r: Random, d: Difficulty): Draft {
  const names = r.shuffle(labels).slice(0, 3);
  const quantifier = d === 1 ? "All" : r.pick(quantifiers);
  const first: Claim = { quantifier, subject: 0, object: 1 };
  const second: Claim = r.integer(0, 1)
    ? { quantifier: quantifier === "No" ? "All" : r.pick(["All", "No"]), subject: 1, object: 2 }
    : { quantifier: "All", subject: 2, object: 0 };
  const worlds = Array.from({ length: 256 }, (_, world) => world).filter((world) => trueInWorld(first, world) && trueInWorld(second, world));
  const candidates = claims.filter((claim) => ![first, second].some((premise) => claim.quantifier === premise.quantifier && claim.subject === premise.subject && claim.object === premise.object));
  const implied = candidates.filter((claim) => worlds.every((world) => trueInWorld(claim, world)));
  const rejected = candidates.filter((claim) => worlds.some((world) => !trueInWorld(claim, world)));
  if (!implied.length) {
    return syllogism(r, 1);
  }
  const answer = r.pick(implied);
  const wording = (claim: Claim) => `${claim.quantifier} ${names[claim.subject]} are ${names[claim.object]}.`;
  return {
    prompt: `${wording(first)} ${wording(second)} Which statement must be true?`,
    correct: text(wording(answer)), wrong: r.shuffle(rejected).slice(0, 4).map((claim) => text(wording(claim), "Ein Gegenbeispiel ist mit den gegebenen Aussagen vereinbar.")),
    hint: "Nutze ausschließlich die beiden Regeln. Prüfe, ob eine falsche Option trotz der Regeln möglich wäre.",
    explanation: `Aus den Mengenregeln folgt zwingend: “${wording(answer)}” Für jede andere Option gibt es mindestens eine erlaubte Gruppenverteilung, in der sie falsch ist.`,
    key: [names.join(","), first.quantifier, second.quantifier, second.subject].join("/"),
  };
}

function ordering(r: Random, d: Difficulty): Draft {
  const names = r.shuffle(orderNames).slice(0, 5);
  const relation: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 4]];
  const lines = r.shuffle(relation).map(([a, b]) => r.integer(0, 1) && d > 1 ? `${names[b]} arrived after ${names[a]}.` : `${names[a]} arrived before ${names[b]}.`);
  const slot = r.integer(0, 4);
  return {
    prompt: `${lines.join(" ")} Who arrived ${["first", "second", "third", "fourth", "last"][slot]}?`,
    correct: text(names[slot]), wrong: names.filter((_, index) => index !== slot).map((name) => text(name)),
    hint: "Schreibe die Hinweise als Kette von früher nach später.",
    explanation: `Die Reihenfolge lautet ${names.join(", ")}. Gesucht ist ${names[slot]}.`,
    key: names.join(","),
  };
}

const revisedFamilies = new Set<Family>(["antonym", "synonym", "ratio", "wordProblem", "ordering", "numberSeries", "figureComparison", "figureSeries", "matrix", "figureOdd"]);
type Variant = (rng: Random, difficulty: Difficulty) => Draft;

const variants: Partial<Record<Family, readonly (Variant | null)[]>> = {
  ratio: [recipeScaling, mixedPriceChange, shadedArea, remainingShare, null, null, null, null],
  numberSeries: [groupedNumbers, numberGridGap, null, null, null],
  wordProblem: [monthlyFeeDifference, ageAcrossYears, null, null, null, null],
  ordering: [queueOrdering, null],
  figureSeries: [railSeries, cornerTileSeries, compoundSeries, beadRingGap, borderedMotifGap, null, null, null],
  matrix: [cornerArcMatrix, singleMotifMatrix, null, null],
  figureOdd: [capsuleOdd, stripedOdd, null, null],
};

export function generateQuestion(family: Family, difficulty: Difficulty, rng: Random): Question {
  const available = variants[family];
  const variant = available && rng.pick(available);
  const draft = variant ? variant(rng, difficulty) : difficulty === 4 ? extraHard[family](rng) : generate[family](rng, difficulty);
  const choices = [draft.correct, ...draft.wrong];
  const expectedChoices = family === "syllogism" && draft.correct.text && ["True", "False", "Uncertain"].includes(draft.correct.text) ? 3 : 5;
  if (choices.length !== expectedChoices || new Set(choices.map(optionKey)).size !== expectedChoices) throw new Error(`Invalid choices for ${family}`);
  const options = rng.shuffle(choices).map((option, index) => ({ ...option, id: String(index) }));
  const correctId = options.find((option) => optionKey(option) === optionKey(draft.correct))!.id;
  const { prompt, stimulus, hint, explanation } = draft;
  const fingerprint = family + ":" + (draft.key ?? JSON.stringify({ prompt, stimulus, ...(family === "figureOdd" ? { choices: choices.map(optionKey).sort() } : {}) }));
  return { family, difficulty, fingerprint, prompt, stimulus, options, correctId, hint, explanation, version: difficulty === 4 || revisedFamilies.has(family) ? 2 : 1 };
}

export const mockVersion = "8";
const blueprint: Record<Area, number> = { verbal: 17, math: 17, spatial: 16 };

type Slot = { family: Family; difficulty: Difficulty };

export function mockSlots(rng: Random, difficulty?: Difficulty): Slot[] {
  const slots = (Object.entries(blueprint) as [Area, number][]).flatMap(([area, count]) => {
    const available = familyKeys().filter((kind) => families[kind].area === area);
    const selected = [...rng.shuffle(available), ...rng.shuffle(available)].slice(0, count);
    while (selected.length < count) selected.push(rng.pick(available));
    const levels = rng.shuffle(Array.from({ length: count }, (_, i) => difficultyLevels[i % difficultyLevels.length]));
    return selected.map((family, index) => ({ family, difficulty: difficulty ?? levels[index] }));
  });
  return rng.shuffle(slots);
}

export function buildQuestions(slots: Slot[], rng: Random, recent: Set<string>, excluded = new Set<string>()) {
  const used = new Set(excluded);
  const recency = new Map([...recent].map((key, index) => [key, index]));
  let repeated = 0;
  const questions = slots.map(({ family, difficulty }) => {
    let repeat: Question | undefined;
    for (let i = 0; i < 250; i++) {
      const item = generateQuestion(family, difficulty, rng);
      if (used.has(item.fingerprint)) continue;
      if (!recent.has(item.fingerprint)) {
        used.add(item.fingerprint);
        return item;
      }
      if (!repeat || recency.get(item.fingerprint)! > recency.get(repeat.fingerprint)!) repeat = item;
      if (i >= 119) break;
    }
    if (!repeat) throw new Error("Für diesen Typ sind nicht genug unterschiedliche Aufgaben verfügbar. Wähle einen kürzeren Drill.");
    used.add(repeat.fingerprint);
    repeated++;
    return repeat;
  });
  return { questions, repeated };
}
