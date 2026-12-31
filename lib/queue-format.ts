import type { Difficulty } from "./catalog.ts";
import { text } from "./question-generation.ts";
import type { Draft, Random } from "./question-generation.ts";

export const orderNames = ["Alex", "Blair", "Casey", "Drew", "Ellis", "Frankie", "Harper", "Jordan", "Morgan", "Quinn", "Riley", "Taylor"];

type Rule = { wording: string; holds: (order: string[]) => boolean };

export function queueOrdering(r: Random, difficulty: Difficulty): Draft {
  const size = Math.min(7, difficulty + 4);
  const names = r.shuffle(orderNames).slice(0, size);
  const [a, b, c, d, e, f, g] = names;
  const before = (first: string, last: string): Rule => ({
    wording: `${first} stands somewhere before ${last}.`,
    holds: (order) => order.indexOf(first) < order.indexOf(last),
  });
  const position = (name: string, slot: number, label: string): Rule => ({
    wording: `${name} stands ${label}.`,
    holds: (order) => order[slot] === name,
  });
  const adjacent = (first: string, second: string): Rule => ({
    wording: `${first} stands immediately before ${second}.`,
    holds: (order) => order.indexOf(first) + 1 === order.indexOf(second),
  });
  const between = (name: string, first: string, second: string): Rule => ({
    wording: `${name} stands somewhere between ${first} and ${second}.`,
    holds: (order) => (order.indexOf(first) - order.indexOf(name)) * (order.indexOf(second) - order.indexOf(name)) < 0,
  });
  const conditional = (name: string, earlier: string): Rule => ({
    wording: `If ${name} is not first, ${earlier} stands somewhere before ${name}.`,
    holds: (order) => order[0] === name || order.indexOf(earlier) < order.indexOf(name),
  });
  const rules = difficulty === 1
    ? [position(a, 0, "first"), adjacent(b, c), before(d, e)]
    : difficulty === 2
      ? [position(f, 5, "last"), adjacent(d, e), before(a, d), between(b, a, c)]
      : difficulty === 3
        ? [position(a, 0, "first"), adjacent(e, f), before(d, g), before(c, e), between(c, b, d), conditional(d, b)]
        : [position(b, 1, "second"), adjacent(e, f), before(d, g), before(b, e), between(c, a, d), conditional(d, a)];

  const candidates = names.flatMap((_, first) => names.slice(first + 1).map((_, offset) => {
    const second = first + 1 + offset;
    const order = [...names];
    [order[first], order[second]] = [order[second], order[first]];
    return { order, violations: rules.filter((rule) => !rule.holds(order)) };
  })).filter((candidate) => candidate.violations.length > 0);
  const ranked = r.shuffle(candidates).sort((left, right) => left.violations.length - right.violations.length);
  const alternatives = new Set<typeof ranked[number]>();
  for (const rule of r.shuffle(rules)) {
    const candidate = ranked.find(({ violations }) => violations.length === 1 && violations[0] === rule);
    if (candidate) alternatives.add(candidate);
  }
  const wrong = [...new Set([...alternatives, ...ranked])].slice(0, 4);
  const occasion = r.pick(["for concert tickets", "at a museum entrance", "at a registration desk", "to board a shuttle"]);
  return {
    prompt: `${size} people are waiting in line ${occasion}.\n\n${r.shuffle(rules).map(({ wording }) => wording).join("\n")}\n\nWhich could be the order from first to last?`,
    correct: text(names.join(", ")),
    wrong: wrong.map(({ order, violations }) => text(order.join(", "), `Diese Reihenfolge verletzt unter anderem die Regel „${violations[0].wording}“`)),
    hint: "Prüfe zuerst feste Plätze und direkte Nachbarschaften. Prüfe anschließend die übrigen Regeln für die verbleibenden Reihenfolgen.",
    explanation: `Die Reihenfolge ${names.join(", ")} erfüllt alle Hinweise. Jede andere Antwort verletzt mindestens einen davon.`,
  };
}
