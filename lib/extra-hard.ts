import { shapes } from "./catalog.ts";
import type { Family } from "./catalog.ts";
import { doubleCompletion, hardVocabulary, semanticOdd } from "./extra-hard-verbal.ts";
import { combinations, grouping, numberComparison, pairedAnalogy } from "./practice-formats.ts";
import { figure, numberChoices, text } from "./question-generation.ts";
import type { Draft, Random } from "./question-generation.ts";

import { sectorSeries, shadedOdd, symbolMatrix } from "./spatial-formats.ts";
import { averageBeforeDiscount, productProfit } from "./reference-formats.ts";

import { duplicateFigures } from "./motif-formats.ts";

function comparison(r: Random): Draft {
  const alphabet = Array.from("B8D0OQIL1S5Z2");
  const count = r.integer(1, 5);
  const matches = new Set(r.shuffle([0, 1, 2, 3, 4, 5]).slice(0, count));
  const rows: [string, string, string][] = Array.from({ length: 6 }, (_, index) => {
    const start = Array.from({ length: 9 }, () => r.pick(alphabet));
    const other = [...start];
    if (!matches.has(index)) {
      const i = r.integer(0, other.length - 1);
      other[i] = r.pick(alphabet.filter((letter) => letter !== other[i]));
    }
    return [String(index + 1), start.join(""), other.join("")];
  });
  return {
    prompt: "How many rows have exactly the same reference on both sides?",
    stimulus: { kind: "table", headers: ["Row", "Reference A", "Reference B"], rows },
    correct: text(count), wrong: [1, 2, 3, 4, 5].filter((value) => value !== count).map((value) => text(value)),
    hint: "Vergleiche jede Zeile einzeln. Achte besonders auf ähnliche Zeichen wie O und 0.",
    explanation: `Gleich sind die Einträge in den Zeilen ${rows.filter(([, a, b]) => a === b).map(([row]) => row).join(", ")}. Das ergibt ${count} Übereinstimmungen.`,
  };
}

function algebra(r: Random): Draft {
  const x = r.integer(4, 25);
  const inner = r.integer(2, 9);
  const left = r.integer(2, 5);
  const right = left + r.integer(1, 4);
  const add = r.integer(2, 12);
  const total = right * x + add - left * (x - inner);
  const noDistribution = (total - add - inner) / (right - left);
  const traps: [number, string][] = [[total - add, "Die Terme mit x stehen noch auf beiden Seiten."]];
  if (Number.isInteger(noDistribution)) traps.push([noDistribution, "Der Faktor vor der Klammer gilt auch für die Konstante."]);
  return {
    prompt: `What value of x satisfies ${left}(x − ${inner}) + ${total} = ${right}x + ${add}?`,
    correct: text(x),
    wrong: numberChoices(r, x, traps),
    hint: "Multipliziere die Klammer aus und bringe die x-Terme auf die gleiche Seite.",
    explanation: `Nach dem Ausmultiplizieren gilt (${right} − ${left})x = ${total} − ${left} × ${inner} − ${add} = ${(right - left) * x}. Also x = ${x}.`,
  };
}

function successivePercentages(r: Random): Draft {
  const original = r.integer(3, 24) * 100;
  const discount = r.pick([20, 25, 40, 50]);
  const increase = r.pick([8, 12, 16, 20, 24]);
  const reduced = original * (100 - discount) / 100;
  const final = reduced * (100 + increase) / 100;
  return {
    prompt: `A price was reduced by ${discount}%, then the reduced price was increased by ${increase}%. The resulting price was $${final}. What was the original price?`,
    correct: text(original),
    wrong: numberChoices(r, original, [[reduced, "Das ist der Zwischenpreis nach dem Rabatt."], [final, "Das ist der Endpreis nach beiden Änderungen."], [reduced + original * increase / 100, "Der Aufschlag bezieht sich auf den reduzierten Preis."]]),
    hint: "Mache die beiden Änderungen in umgekehrter Reihenfolge rückgängig.",
    explanation: `$${final} × 100 ÷ ${100 + increase} = $${reduced} nach dem Rabatt. $${reduced} × 100 ÷ ${100 - discount} = $${original} vor dem Rabatt.`,
  };
}

function wordProblem(r: Random): Draft {
  const a = r.integer(3, 9);
  const b = r.integer(2, 8);
  const blocks = r.integer(3, 8);
  const variant = r.integer(0, 4);
  if (variant === 0) {
    const paid = a + 1;
    const free = b >= 5 ? 2 : 1;
    const items = (paid + free) * blocks + r.integer(1, paid - 1);
    const price = (2 * a + b) * 25;
    const charge = (items - blocks * free) * price;
    return {
      prompt: `Each notebook costs $${(price / 100).toFixed(2)}. For every group of ${paid + free} notebooks, ${free} are free. All remaining notebooks are full price. How much do ${items} notebooks cost in dollars?`,
      correct: text((charge / 100).toFixed(2)), wrong: numberChoices(r, charge, [[items * price, "Das ist der Preis ohne Aktion."], [(items - free) * price, "Rabatt gilt für jede vollständige Gruppe."], [(items - (blocks + 1) * free) * price, "Eine unvollständige Gruppe zählt nicht."]]).map((option) => ({ ...option, text: (Number(option.text) / 100).toFixed(2) })),
      hint: "Bestimme die Zahl vollständiger Gruppen und die Menge zum Vollpreis.",
      explanation: `${blocks} volle Gruppen enthalten ${blocks * free} Gratishefte. Für ${items - blocks * free} Hefte fallen jeweils $${(price / 100).toFixed(2)} an. Gesamt: $${(charge / 100).toFixed(2)}.`,
    };
  }
  if (variant === 1) {
    const returnFactor = r.integer(2, 4);
    const speed = returnFactor * a * 5;
    const outboundHours = (returnFactor + 1) * blocks;
    const savedHours = blocks;
    const distance = speed * outboundHours;
    const faster = distance / (outboundHours - savedHours) - speed;
    return {
      prompt: `A delivery truck covers ${distance} km at ${speed} km/h. On the way back it covers the same distance at a constant speed and arrives ${savedHours} hours sooner. By how many km/h did its speed increase?`,
      correct: text(faster), wrong: numberChoices(r, faster, [[speed + faster, "Das ist die gesamte Rückfahrtgeschwindigkeit."], [savedHours, "Das ist die eingesparte Zeit in Stunden."]]),
      hint: "Berechne die Dauer der Hinfahrt und dann die für die Rückfahrt verfügbare Zeit.",
      explanation: `Hinfahrt: ${distance} ÷ ${speed} = ${outboundHours} h. Rückfahrt: ${outboundHours} − ${savedHours} = ${outboundHours - savedHours} h und damit ${speed + faster} km/h. Die Differenz beträgt ${faster} km/h.`,
    };
  }
  if (variant === 2) {
    const rate = a * 4;
    const planned = b + 3;
    const time = blocks + 2;
    const remaining = time - 2;
    const expected = planned * rate * time;
    const lost = 2 * rate * 2;
    const extra = rate * remaining * a - lost;
    return {
      prompt: `${planned} identical labeling machines were booked for ${time} hours at ${rate} packages per hour per machine. In the first two hours, two machines were offline, then all the booked machines returned. A new shipment adds ${extra} packages to the original target of ${expected}. How many additional identical machines must run for the remaining ${remaining} hours to reach the new target?`,
      correct: text(a),
      wrong: numberChoices(r, a, [[a - 1, "Rechne sowohl die zusätzliche Sendung als auch den Ausfall ein."], [planned + a, "Gesucht sind nur die zusätzlichen Maschinen."]]),
      hint: "Berechne den Rückstand nach zwei Stunden und addiere die neue Sendung. Teile durch die Leistung einer Maschine in der Restzeit.",
      explanation: `Der Ausfall kostet 2 × 2 × ${rate} = ${lost} Pakete. Zusammen mit der neuen Sendung fehlen ${extra + lost} Pakete. Eine Maschine schafft in der Restzeit ${remaining} × ${rate} = ${remaining * rate} Pakete. Es fehlen daher ${a} Maschinen.`,
    };
  }
  if (variant === 3) {
    const avg = a + 20;
    const count = b + 3;
    const old = avg - blocks;
    const added = old + count * 2;
    return {
      prompt: `The mean of ${count} readings is ${avg}. One reading of ${old} is replaced, and the mean rises by 2. What is the new reading?`,
      correct: text(added), wrong: numberChoices(r, added, [[old + 2, "Der Durchschnitt steigt um 2, nicht nur der Einzelwert."], [avg + 2, "Das ist der neue Durchschnitt."], [count * 2, "Das ist die Änderung der Summe."]]),
      hint: "Eine Änderung des Durchschnitts gilt für die gesamte Anzahl der Messwerte.",
      explanation: `Die Summe steigt um ${count} × 2 = ${count * 2}. Der einzige geänderte Wert wird daher ${old} + ${count * 2} = ${added}.`,
    };
  }
  const low = (a + 3) * 20;
  const high = low + 60 + b * 20;
  const budget = high * blocks + r.integer(1, high - 1);
  const lowCount = Math.floor(budget / low);
  const answer = lowCount - blocks;
  return {
    prompt: `A hardware shop sells small clips for ${low} cents each and large clips for ${high} cents each. With a budget of ${budget} cents, how many more small clips than large clips could you buy if you bought only one size?`,
    correct: text(answer), wrong: numberChoices(r, answer, [[lowCount, "Das ist die Zahl der kleinen Klammern."], [blocks, "Das ist die Zahl der großen Klammern."]]),
    hint: "Teile das Budget separat durch beide Preise. Runde jeweils auf ganze Stücke ab.",
    explanation: `Ganzzahlig passen ${lowCount} kleine oder ${blocks} große Klammern ins Budget. Der Unterschied beträgt ${answer}.`,
  };
}

function interleavedNumbers(r: Random): Draft {
  const first = r.integer(3, 14);
  const second = r.integer(22, 38);
  const increase = r.integer(4, 9);
  const growth = r.integer(2, 5);
  const decrease = r.integer(2, 6);
  const variant = r.integer(0, 1);
  const foursome = [first, first + increase, first + 2 * increase + growth, first + 3 * increase + 3 * growth];
  const alternate = [second, second - decrease, second - 2 * decrease, second - 3 * decrease];
  const terms = foursome.flatMap((value, i) => variant ? [alternate[i], value] : [value, alternate[i]]);
  const answer = terms[7];
  return {
    prompt: `What comes next? ${terms.slice(0, 7).join(", ")}, …`,
    correct: text(answer), wrong: numberChoices(r, answer, [[terms[6], "Hier laufen zwei Teilfolgen ineinander."], [terms[5], "Auch die gerade Teilfolge ändert sich."]]),
    hint: "Trenne die Zahlen an ungeraden und geraden Positionen. Prüfe dann die Differenzen.",
    explanation: `Eine Teilfolge fällt jeweils um ${decrease}. In der anderen wachsen die Schritte von ${increase} auf ${increase + growth} und ${increase + 2 * growth}. Gefragt ist die gerade Teilfolge. Es folgt ${answer}.`,
  };
}

function letterGroups(r: Random): Draft {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const directions = r.shuffle([-2, -1, 1, 2]).slice(0, 3);
  const anchors = directions.map((step) => step > 0 ? r.integer(0, 25 - 4 * step) : r.integer(-4 * step, 25));
  const frame = (i: number) => anchors.map((start, column) => alphabet[start + i * directions[column]]).join("");
  const frames = Array.from({ length: 5 }, (_, i) => {
    const raw = frame(i);
    return i % 2 ? [...raw].reverse().join("") : raw;
  });
  const answer = frames[4];
  const wrong = new Set([frames[3], [...answer].reverse().join(""), frame(3)]);
  wrong.delete(answer);
  for (const [i, letter] of [...answer].entries()) {
    const replacement = alphabet[(alphabet.indexOf(letter) + 1) % alphabet.length];
    wrong.add(answer.slice(0, i) + replacement + answer.slice(i + 1));
  }
  wrong.add(alphabet[(alphabet.indexOf(answer[0]) + 2) % alphabet.length] + answer.slice(1));
  return {
    prompt: `What group of letters comes next? ${frames.slice(0, 4).join(" · ")} · …`,
    correct: text(answer), wrong: [...wrong].slice(0, 4).map((entry) => text(entry)),
    hint: "Lies die zweite und vierte Gruppe rückwärts. Vergleiche dann die Buchstaben an derselben Stelle.",
    explanation: `Jede zweite Gruppe ist umgekehrt dargestellt. Nach dem Zurückdrehen ändern sich die drei Alphabetpositionen pro Schritt um ${directions.map((step) => step > 0 ? `+${step}` : step).join(", ")}. Gruppe 5 lautet ${answer}.`,
  };
}

function data(r: Random): Draft {
  const names = r.shuffle(["North", "South", "East", "West", "Central"]).slice(0, 4);
  const amounts = r.shuffle(Array.from({ length: 12 }, (_, i) => (i + 2) * 20)).slice(0, 4);
  const variant = r.integer(0, 2);
  if (variant === 2) {
    const loads = [20, 40, 60, 80];
    const weights = loads.map((load) => load * r.integer(10, 20));
    const i = r.integer(0, loads.length - 1);
    const packageShare = r.pick([10, 20, 25]);
    const weightShare = 2 * packageShare;
    const answer = weights[i] * 2 / loads[i];
    return {
      prompt: `Express parcels made up ${packageShare}% of parcels and ${weightShare}% of the total parcel weight at the ${names[i]} depot. What was the mean weight in kg of an express parcel at that depot?`,
      stimulus: { kind: "table", headers: ["Depot", "Parcels", "Weight (kg)"], rows: names.map((name, j) => [name, loads[j], weights[j]]) },
      correct: text(answer),
      wrong: numberChoices(r, answer, [[weights[i] / loads[i], "Das ist der Mittelwert aller Pakete."], [weights[i] * weightShare / 100, "Das ist das Gesamtgewicht aller Expresspakete."]]),
      hint: "Berechne Gewicht und Anzahl der Expresspakete separat. Teile erst dann.",
      explanation: `${weightShare} % von ${weights[i]} kg sind ${weights[i] * weightShare / 100} kg. ${packageShare} % von ${loads[i]} Paketen sind ${loads[i] * packageShare / 100}. Pro Expresspaket sind es ${answer} kg.`,
    };
  }
  if (variant === 1) {
    const percentages = r.shuffle([10, 15, 20, 25, 30, 35, 40]).slice(0, 4);
    const first = amounts[0] * percentages[0] / 100;
    const second = amounts[1] * percentages[1] / 100;
    const answer = first + second;
    return {
      prompt: `Across ${names[0]} and ${names[1]}, how many orders were returned in total?`,
      stimulus: { kind: "table", headers: ["Branch", "Orders", "Returned"], rows: names.map((name, i) => [name, amounts[i], `${percentages[i]}%`]) },
      correct: text(answer), wrong: numberChoices(r, answer, [[first, "Das ist nur die erste Filiale."], [second, "Das ist nur die zweite Filiale."], [percentages[0] + percentages[1], "Die beiden Prozentsätze haben verschiedene Bezugsgrößen."]]),
      hint: "Berechne die Zahl der Retouren pro Filiale, bevor du addierst.",
      explanation: `${amounts[0]} × ${percentages[0]} % = ${first} und ${amounts[1]} × ${percentages[1]} % = ${second}. Insgesamt sind es ${answer} Retouren.`,
    };
  }
  const people = [r.integer(2, 7) * 100, r.integer(2, 7) * 100];
  const first = r.integer(10, 31);
  const second = r.integer(10, 31);
  const split = [first, second, r.integer(8, 20), 0];
  split[3] = 100 - split[0] - split[1] - split[2];
  const combined = people[0] + people[1];
  const answer = combined * (first + second) / 100;
  return {
    prompt: `There are ${people[0]} regular subscribers and ${people[1]} trial subscribers. The chart shows the percentage of all subscribers in each region. How many subscribers are in ${names[0]} and ${names[1]} combined?`,
    stimulus: { kind: "bars", headers: ["Region", "Share of all subscribers (%)"], rows: names.map((name, i) => [name, split[i]]) },
    correct: text(answer), wrong: numberChoices(r, answer, [[first + second, "Das ist der Prozentwert, keine Personenzahl."], [people[0] * (first + second) / 100, "Auch die Probeabos zählen."]]),
    hint: "Addiere erst die Abonnentenzahlen. Bestimme dann aus beiden Balken den Anteil an dieser Gesamtzahl.",
    explanation: `${people[0]} + ${people[1]} = ${combined} Abos. Beide Regionen machen ${first} % + ${second} % = ${first + second} % davon aus. Das sind ${answer} Abos.`,
  };
}

function syllogism(r: Random): Draft {
  const [a, b, c, d, e] = r.shuffle(["nors", "pelds", "vims", "taves", "drelks", "lurns", "marps", "sorps", "wexes", "zents"]);
  const askUnknown = r.integer(0, 1) === 0;
  const unknown = `Some ${a} are ${e}.`;
  const implied = `Some ${c} are ${b}.`;
  const falseClaims = [`Some ${a} are ${d}.`, `No ${b} are ${c}.`, `No ${a} are ${b}.`];
  return {
    prompt: `All ${a} are ${b}. All ${b} are ${c}. No ${c} are ${d}. At least one ${a.slice(0, -1)} exists. All ${e} are ${c}. Which statement ${askUnknown ? "could be true but is not guaranteed" : "must be true"}?`,
    correct: text(askUnknown ? unknown : implied),
    wrong: [...falseClaims, askUnknown ? implied : unknown].map((claim) => text(claim)),
    hint: "Kombiniere die Mengenregeln. Eine erlaubte Überschneidung bedeutet noch nicht, dass sie auftreten muss.",
    explanation: `Mindestens ein Exemplar gehört zugleich zu „${a}“, „${b}“ und „${c}“, keines davon zu „${d}“. „${e}“ liegt ebenfalls in „${c}“, aber eine Überschneidung mit „${a}“ ist weder vorgeschrieben noch ausgeschlossen.`,
  };
}

function ordering(r: Random): Draft {
  const [a, b, c, d, e, f, g] = r.shuffle(["Alex", "Blair", "Casey", "Drew", "Ellis", "Frankie", "Harper", "Jordan", "Morgan", "Quinn", "Riley", "Taylor"]);
  return {
    prompt: `Seven runners finish in different positions. The runners are ${[a, b, c, d, e, f, g].sort().join(", ")}. ${a} finishes second. ${b} finishes immediately before ${c}. ${d} finishes after ${c} but before ${e}. Which statement is impossible?`,
    correct: text(`${d} finishes fourth.`),
    wrong: [`${f} finishes first.`, `${f} finishes last.`, `${c} finishes fourth.`, `${c} finishes fifth.`].map((claim) => text(claim)),
    hint: "Suche zuerst Platz für das benachbarte Paar. Prüfe, wie viele Läufer danach folgen müssen.",
    explanation: `Das benachbarte Paar kann frühestens auf Platz 3 und 4 stehen, da Platz 2 belegt ist. ${d} muss somit mindestens auf Platz 5 sein. Die übrigen Aussagen sind mit einer zulässigen Reihenfolge vereinbar.`,
  };
}

function transform(r: Random, reflected: boolean): Draft {
  const cells = Array.from({ length: 16 }, (_, i) => i);
  const rotate = (value: number) => value % 4 * 4 + 3 - Math.floor(value / 4);
  const flip = (value: number) => Math.floor(value / 4) * 4 + 3 - value % 4;
  const key = (points: number[]) => [...points].sort((a, b) => a - b).join(",");
  const orbitOf = (points: number[]) => {
    const rotations = [points];
    for (let turn = 1; turn < 4; turn++) rotations.push(rotations[turn - 1].map(rotate));
    return [...rotations, ...rotations.map((entry) => entry.map(flip))];
  };
  let orbit: number[][];
  do {
    orbit = orbitOf(r.shuffle(cells).slice(0, r.integer(6, 9)));
  } while (new Set(orbit.map(key)).size < 8);
  const angle = r.pick([1, 2, 3]);
  const answer = angle + (reflected ? 4 : 0);
  return {
    prompt: reflected ? `Rotate the grid ${angle * 90}° clockwise, then reflect it across the vertical midline. Which result is correct?` : `Which option is the grid after a ${angle * 90}° clockwise rotation?`,
    stimulus: { kind: "figures", columns: 1, figures: [figure(orbit[0], 4).figure] },
    correct: figure(orbit[answer], 4),
    wrong: r.shuffle(orbit.filter((_, i) => i !== answer)).slice(0, 4).map((entry) => figure(entry, 4)),
    hint: "Verfolge eine auffällige Gruppe markierter Felder. Zähle Zeile und Spalte vor und nach jedem Schritt.",
    explanation: `Bei jeder 90°-Drehung wird aus (Zeile, Spalte) die Position (Spalte, 5 − Zeile). Führe das ${angle}-mal aus${reflected ? " und ersetze erst danach die Spalte durch 5 minus Spalte" : ""}.`,
    key: `${key(orbit[0])}/${angle}`,
  };
}

function figureSeries(r: Random): Draft {
  const corners = [0, 2, 8, 6];
  const edges = [1, 5, 7, 3];
  const c = r.integer(0, 3);
  const e = r.integer(0, 3);
  const step = r.pick([1, 3]);
  const edgeStep = r.pick([1, 3]);
  const phase = r.integer(0, 1);
  const frame = (i: number) => [
    corners[(c + i * step) % 4],
    edges[(e + Math.ceil(i / 2) * edgeStep) % 4],
    ...((i + phase) % 3 < 2 ? [4] : []),
  ];
  const answer = frame(5);
  const otherCorner = corners.find((cell) => cell !== answer[0])!;
  const otherEdge = edges.find((cell) => cell !== answer[1])!;
  return {
    prompt: "Which grid comes next in the figure sequence?",
    stimulus: { kind: "figures", columns: 6, figures: [...Array.from({ length: 5 }, (_, i) => figure(frame(i)).figure), null] },
    correct: figure(answer),
    wrong: [
      figure([otherCorner, ...answer.slice(1)]),
      figure([answer[0], otherEdge, ...answer.slice(2)]),
      figure(answer.length === 2 ? [...answer, 4] : answer.slice(0, 2)),
      figure([otherCorner, otherEdge, ...answer.slice(2)]),
    ],
    hint: "Verfolge die Ecke, die Kantenmitte und das Zentrum getrennt.",
    explanation: `Die Ecke bewegt sich in jedem Schritt ${step === 1 ? "im" : "gegen den"} Uhrzeigersinn. Die Kantenmitte bewegt sich ${edgeStep === 1 ? "im" : "gegen den"} Uhrzeigersinn in jedem zweiten Schritt und bleibt sonst stehen. Das Zentrum wiederholt zwei markierte und ein leeres Feld.`,
  };
}

function matrix(r: Random): Draft {
  const cells = Array.from({ length: 9 }, (_, i) => i);
  const combine = (a: number[], b: number[]) => [...a.filter((cell) => !b.includes(cell)), ...b.filter((cell) => !a.includes(cell))];
  const row = () => {
    const [common, ...rest] = r.shuffle(cells);
    return [[common, ...rest.slice(0, 2)], [common, ...rest.slice(2, 4)]];
  };
  const rows = Array.from({ length: 3 }, row);
  const [a, b] = rows[2];
  return {
    prompt: "Which grid completes the matrix?",
    stimulus: { kind: "figures", columns: 3, figures: rows.flatMap(([left, middle], i) => [figure(left).figure, figure(middle).figure, i === 2 ? null : figure(combine(left, middle)).figure]) },
    correct: figure(combine(a, b)),
    wrong: [figure([...new Set([...a, ...b])]), figure(a), figure(b), figure([a[0]])],
    hint: "Vergleiche jede Zelle in den ersten beiden Gittern einer Zeile mit der entsprechenden Zelle im dritten Gitter.",
    explanation: "Rechts sind genau die Felder markiert, die in nur einem der beiden Ausgangsgitter markiert sind. Doppelte Markierungen löschen sich.",
  };
}

function nestedOdd(r: Random): Draft {
  const [a, b, c, d, e, f] = r.shuffle(shapes);
  const innerRepeatsOuter = r.integer(0, 1) === 0;
  const normal = [[a, b], [c, d], [d, a], [f, c]];
  return {
    prompt: "Which design breaks the pattern?",
    correct: { figure: { outer: e, middle: f, inner: r.pick([a, b, c, d]) } },
    wrong: normal.map(([outer, middle]) => ({ figure: { outer, middle, inner: innerRepeatsOuter ? outer : middle } })),
    hint: "Vergleiche die drei ineinanderliegenden Formen, besonders die kleinste.",
    explanation: `Bei vier Figuren wiederholt die kleinste Form die ${innerRepeatsOuter ? "äußerste" : "mittlere"} Form. Beim Ausreißer sind alle drei Formen verschieden.`,
  };
}

export const extraHard: Record<Family, (r: Random) => Draft> = {
  antonym: (r) => hardVocabulary(r, true),
  synonym: (r) => hardVocabulary(r, false),
  analogy: (r) => pairedAnalogy(r, true),
  completion: doubleCompletion,
  comparison,
  wordOdd: semanticOdd,
  arithmetic: algebra,
  numberComparison: (r) => numberComparison(r, 4),
  ratio: (r) => r.integer(0, 3) === 0 ? averageBeforeDiscount(r) : successivePercentages(r),
  wordProblem,
  combinations: (r) => combinations(r, 4),
  numberSeries: interleavedNumbers,
  letterSeries: letterGroups,
  data: (r) => r.integer(0, 3) === 0 ? productProfit(r) : data(r),
  syllogism,
  grouping: (r) => grouping(r, 4),
  ordering,
  rotation: (r) => transform(r, false),
  reflection: (r) => transform(r, true),
  figureSeries: (r) => r.integer(0, 1) === 0 ? sectorSeries(r, 4) : figureSeries(r),
  matrix: (r) => r.integer(0, 1) === 0 ? symbolMatrix(r, 4) : matrix(r),
  figureComparison: (r) => duplicateFigures(r, 4),
  figureOdd: (r) => r.integer(0, 1) === 0 ? shadedOdd(r, 4) : nestedOdd(r),
};
