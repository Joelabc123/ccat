import { numberChoices, text } from "./question-generation.ts";
import type { Draft, Random } from "./question-generation.ts";

export function ageChain(r: Random): Draft {
  const [a, b, c, d] = r.shuffle(["Leah", "Owen", "Maya", "Felix", "Samir", "Nina"]);
  const youngest = r.integer(5, 9);
  const factor = r.integer(3, 5);
  const gap = r.integer(3, 8);
  const known = youngest * factor;
  const answer = youngest * 2 + gap;
  return {
    prompt: `${a} is ${gap} years older than ${b}. ${b} is twice as old as ${c}, and ${c} is one-${["third", "fourth", "fifth"][factor - 3]} the age of ${d}. If ${d} is ${known}, how old is ${a}?`,
    correct: text(answer), wrong: numberChoices(r, answer, [[youngest, "Das ist das Alter der jüngsten Person."], [youngest * 2, "Der Altersunterschied fehlt."], [youngest + gap, "Vor dem Addieren noch verdoppeln."]]),
    hint: "Beginne mit dem bekannten Alter und arbeite dich durch die Beziehungen vor.",
    explanation: `${c} ist ${known} ÷ ${factor} = ${youngest}, ${b} ist ${youngest * 2}, und ${a} ist ${youngest * 2} + ${gap} = ${answer} Jahre alt.`,
  };
}

export function percentAge(r: Random): Draft {
  const older = r.integer(3, 5) * 10;
  const percent = r.pick([20, 30, 40]);
  const younger = older * (100 - percent) / 100;
  const factor = r.pick([3, 4]);
  const answer = younger * factor;
  return {
    prompt: `Iris is ${percent}% younger than her ${older}-year-old cousin. Her grandmother is ${factor} times as old as Iris. How old is her grandmother?`,
    correct: text(answer), wrong: numberChoices(r, answer, [[older * factor, "Der Faktor bezieht sich auf Iris."], [younger, "Das ist das Alter von Iris."]]),
    hint: "Rechne erst aus, wie alt Iris ist.",
    explanation: `Iris ist ${100 - percent} % von ${older}, also ${younger} Jahre alt. Ihre Großmutter ist ${factor} × ${younger} = ${answer} Jahre alt.`,
  };
}

export function wholePackages(r: Random): Draft {
  const size = r.pick([6, 8, 10, 12, 15]);
  const price = r.integer(3, 9);
  const packs = r.integer(3, 7);
  const items = (packs - 1) * size + r.integer(1, size - 1);
  const answer = packs * price;
  return {
    prompt: `A box of ${size} candles costs $${price}. Candles are sold only in full boxes. What is the least you can pay to get at least ${items} candles?`,
    correct: text(answer), wrong: numberChoices(r, answer, [[(packs - 1) * price, "Damit fehlen noch Kerzen."], [(packs + 1) * price, "Eine Packung weniger genügt bereits."], [packs, "Gesucht ist der Preis."]]),
    hint: "Bestimme die kleinste ganze Packungszahl, die ausreicht.",
    explanation: `${packs - 1} Packungen enthalten nur ${(packs - 1) * size} Kerzen. ${packs} Packungen reichen und kosten ${packs} × $${price} = $${answer}.`,
  };
}

export function averageBounds(r: Random): Draft {
  const count = r.integer(4, 8);
  const low = r.integer(7, 18);
  const high = low + r.integer(4, 9);
  const answer = r.pick([low, high]);
  return {
    prompt: `The sum of ${count} numbers is strictly between ${low * count} and ${high * count}. Which value cannot be their arithmetic mean?`,
    correct: text(answer), wrong: r.shuffle([low + 0.25, low + 0.5, low + 1, high - 1, high - 0.25]).slice(0, 4).map((value) => text(value)),
    hint: "Teile beide Grenzen der Summe durch die Anzahl.",
    explanation: `Der Durchschnitt liegt strikt zwischen ${low} und ${high}. Der Grenzwert ${answer} ist ausgeschlossen.`,
  };
}

export function hourlyRevenue(r: Random): Draft {
  const machines = r.integer(2, 5);
  const hours = r.integer(3, 9);
  const perMachine = r.integer(3, 12) * 5;
  const revenue = machines * hours * perMachine;
  return {
    prompt: `${machines} identical machines earn a total of $${revenue} in ${hours} hours. How much does hourly revenue increase if one identical machine is added?`,
    correct: text(perMachine), wrong: numberChoices(r, perMachine, [[revenue / hours, "Das ist der bisherige Stundenumsatz."], [perMachine * (machines + 1), "Das ist der neue Gesamtumsatz pro Stunde."], [revenue / machines, "Dieser Betrag gilt für den gesamten Zeitraum."]]),
    hint: "Teile den Gesamtumsatz zuerst durch die Stunden und dann durch die Anzahl der Maschinen.",
    explanation: `Pro Stunde bringen die ${machines} Maschinen zusammen $${revenue / hours}. Eine weitere Maschine bringt pro Stunde zusätzlich $${perMachine}.`,
  };
}

export function averageBeforeDiscount(r: Random): Draft {
  const percent = r.pick([10, 20, 25, 30, 40]);
  const count = r.integer(3, 7);
  const original = r.integer(3, 9) * 20;
  const discounted = original * (100 - percent) / 100;
  return {
    prompt: `After a ${percent}% discount on each of ${count} items, a shopper pays $${discounted * count} in total. What was the average price per item before the discount?`,
    correct: text(original), wrong: numberChoices(r, original, [[discounted, "Das ist der Durchschnitt nach dem Rabatt."], [original * count, "Das ist der Gesamtpreis vor dem Rabatt."]]),
    hint: "Bestimme den durchschnittlichen Angebotspreis. Welchem Prozentsatz des alten Durchschnitts entspricht er?",
    explanation: `Der Angebotspreis beträgt durchschnittlich $${discounted}. Das sind ${100 - percent} % des ursprünglichen Durchschnitts von $${original}.`,
  };
}

export function productProfit(r: Random): Draft {
  const names = r.shuffle(["Aster", "Birch", "Cedar", "Dune", "Elm"]);
  const margins = r.shuffle([0, 1, 2, 3, 4]).map((index) => 70 + index * 6 + r.integer(0, 4));
  const rows = names.map((name, i): [string, number, number, number, number] => {
    const parts = r.integer(65, 110);
    const assembly = r.integer(20, 50);
    const packing = r.integer(5, 20);
    return [name, parts, assembly, packing, parts + assembly + packing + margins[i]];
  });
  const answer = names[margins.indexOf(Math.max(...margins))];
  return {
    prompt: "Which product earns the highest profit per unit? All amounts are in dollars per unit.",
    stimulus: { kind: "table", headers: ["Product", "Parts", "Assembly", "Packing", "Sale price"], rows },
    correct: text(answer), wrong: names.filter((name) => name !== answer).map((name) => text(name)),
    hint: "Ziehe vom Verkaufspreis alle drei Kosten pro Stück ab.",
    explanation: `Gewinn pro Stück: ${names.map((name, i) => `${name} $${margins[i]}`).join(", ")}. ${answer} hat den höchsten Gewinn.`,
  };
}

export function groupedLetters(r: Random): Draft {
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const step = r.pick([-2, -1, 1, 2]);
  const gap = r.integer(1, 3);
  const start = r.integer(Math.max(0, -4 * step), 25 - 2 * gap - Math.max(0, 4 * step));
  const group = (first: number) => [first, first + gap, first + 2 * gap].map((index) => letters[index]).join("");
  const first = start + step * 4;
  const answer = group(first);
  const [a, b, c] = answer;
  return {
    prompt: `Which group of letters comes next? ${Array.from({ length: 4 }, (_, i) => group(start + i * step)).join(" · ")} · …`,
    correct: text(answer),
    wrong: [group(first - step), c + b + a, a + c + b, b + a + c].map((value) => text(value)),
    hint: "Vergleiche die ersten, zweiten und dritten Buchstaben jeweils untereinander.",
    explanation: `Alle drei Buchstaben bewegen sich pro Gruppe ${Math.abs(step)} Stelle${Math.abs(step) === 1 ? "" : "n"} im Alphabet ${step > 0 ? "vorwärts" : "rückwärts"}. Es folgt ${answer}.`,
  };
}

export function alternatingSteps(r: Random): Draft {
  const start = r.integer(3, 26);
  const step = r.pick([-1, 1]) * r.integer(2, 6);
  const terms = [start];
  for (let i = 1; i <= 5; i++) terms.push(terms[i - 1] + (i % 2 ? i : -i) * step);
  const answer = terms[5];
  return {
    prompt: `What comes next? ${terms.slice(0, 5).join(", ")}, …`,
    correct: text(answer), wrong: numberChoices(r, answer, [[terms[4] + step, "Die Schrittweite wächst weiter."], [terms[4] - 5 * step, "Das Vorzeichen wechselt."], [terms[4] + 4 * step, "Der nächste Schritt ist fünfmal so groß wie der erste."]], false),
    hint: "Schreibe die Differenzen auf. Betrachte Vorzeichen und Betrag getrennt.",
    explanation: `Die Differenzen lauten ${[step, -2 * step, 3 * step, -4 * step, 5 * step].join(", ")}. Der nächste Wert ist ${answer}.`,
  };
}

export function accessRule(r: Random): Draft {
  const [place, pass] = r.pick([["makerspace", "an induction card"], ["research archive", "a staff permit"], ["practice studio", "a booking pass"], ["equipment room", "a training certificate"]]);
  const age = r.integer(15, 21);
  const person = r.pick(["Alex", "Jordan", "Casey", "Frankie", "Morgan"]);
  const result = r.pick(["True", "False", "Uncertain"]);
  const actual = result === "True" ? age : age - r.integer(1, 3);
  const details = result === "Uncertain" ? "" : ` and does not have ${pass}`;
  return {
    prompt: `Assume the first two statements are true. Decide whether the third is true, false, or uncertain.\n\n1. A visitor can enter the ${place} if they are at least ${age} years old or have ${pass}. Visitors who meet neither condition cannot enter.\n2. ${person} is ${actual} years old${details}.\n3. ${person} can enter the ${place}.`,
    correct: text(result), wrong: ["True", "False", "Uncertain"].filter((choice) => choice !== result).map((choice) => text(choice)),
    hint: "Eine der beiden Bedingungen reicht. Prüfe, welche Informationen über Alter und Nachweis vorliegen.",
    explanation: result === "True" ? "Das Mindestalter ist erreicht. Damit ist der Zutritt erlaubt."
      : result === "False" ? "Das Mindestalter ist nicht erreicht und der Nachweis fehlt. Damit ist der Zutritt ausgeschlossen."
      : "Das Mindestalter ist nicht erreicht. Ob ein Nachweis vorliegt, bleibt offen. Daher kann man den Zutritt nicht ableiten oder ausschließen.",
  };
}

export function matchingRows(r: Random): Draft {
  const names = r.shuffle(["Dover", "York", "Perth", "Leeds", "Bath", "Exeter", "Truro"]).slice(0, 5);
  const count = r.integer(1, 5);
  const matching = new Set(r.shuffle(names).slice(0, count));
  const rows = names.map((name, index): [string, string, string] => {
    const year = r.integer(2011, 2025);
    const quantity = r.integer(1200, 9900);
    const tag = r.pick(["DayPass", "FlexTicket", "WeekCard", "RailVoucher"]);
    const left = `${name} ${year} ${tag} ${quantity}`;
    const right = matching.has(name) ? left : r.pick([
      `${name} ${year} ${tag.replace(/[A-Z]/g, (char, offset) => offset ? "-" + char : char)} ${quantity}`,
      `${name} ${year + 1} ${tag} ${quantity}`,
      `${name} ${year} ${tag} ${quantity + 10}`,
    ]);
    return [String(index + 1), left, right];
  });
  return {
    prompt: "How many rows have exactly the same entry in both columns?",
    stimulus: { kind: "table", headers: ["Row", "Left entry", "Right entry"], rows },
    correct: text(count), wrong: [1, 2, 3, 4, 5].filter((value) => value !== count).map((value) => text(value)),
    hint: "Vergleiche die Zeilen einzeln. Prüfe auch Bindestriche und einzelne Ziffern.",
    explanation: `Übereinstimmende Zeilen: ${rows.filter(([, a, b]) => a === b).map(([row]) => row).join(", ")}. Das ergibt ${count}.`,
  };
}
