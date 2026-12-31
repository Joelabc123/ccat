import assert from "node:assert/strict";
import { test } from "node:test";
import { difficultyLevels } from "./catalog.ts";
import type { Figure, Question } from "./catalog.ts";
import { generateQuestion, randomSource } from "./generate.ts";

function ofKind<K extends Extract<Figure, { kind: string }>["kind"]>(figure: Figure | null | undefined, kind: K) {
  assert.ok(figure && "kind" in figure && figure.kind === kind);
  return figure as Extract<Figure, { kind: K }>;
}

function exactAnswer(question: Question, predicate: (option: Question["options"][number]) => boolean) {
  assert.deepEqual(question.options.filter(predicate).map(({ id }) => id), [question.correctId]);
}

function measure(value: string) {
  const match = value.match(/^(?:(\d+) )?(\d+)\/(\d+)/);
  return match ? Number(match[1] ?? 0) + Number(match[2]) / Number(match[3]) : Number.parseInt(value, 10);
}

test("Every level generates correct recipe, price, area and grouped number questions", () => {
  for (const difficulty of difficultyLevels) {
    const seen = new Set<string>();
    for (let seed = 0; seed < 180; seed++) {
      const ratio = generateQuestion("ratio", difficulty, randomSource(seed));
      const recipe = ratio.prompt.match(/for (\d+) .+ uses ([\d/ ]+) cups? of .+ make (\d+) /);
      const price = ratio.prompt.match(/initially cost \$(\d+)\. Its price first (increased|decreased) by (\$?\d+%?) and then (increased|decreased) by (\$?\d+%?)/);
      if (recipe) {
        seen.add("recipe");
        const [, source, quantity, target] = recipe;
        const expected = measure(quantity) * Number(target) / Number(source);
        exactAnswer(ratio, ({ text }) => Math.abs(measure(text!) - expected) < 1e-10);
      } else if (price) {
        seen.add("price");
        const change = (base: number, direction: string, value: string) => {
          const delta = value.endsWith("%") ? base * Number.parseInt(value, 10) / 100 : Number(value.slice(1));
          return base + (direction === "increased" ? delta : -delta);
        };
        const original = Number(price[1]);
        const end = change(change(original, price[2], price[3]), price[4], price[5]);
        const delta = (end - original) / original * 100;
        exactAnswer(ratio, ({ text }) => {
          if (text === "No change") return delta === 0;
          const amount = Number.parseFloat(text!) * (text!.endsWith("increase") ? 1 : -1);
          return Math.abs(amount - delta) < 1e-10;
        });
      } else if (ratio.stimulus?.kind === "figures") {
        seen.add("area");
        const { masks, columns } = ofKind(ratio.stimulus.figures[0], "areaGrid");
        assert.equal(masks.length % columns, 0);
        const area = masks.reduce((total, mask) => total + Array.from(mask.toString(2)).filter((bit) => bit === "1").length / 4, 0);
        const expected = ratio.prompt.includes("unshaded") ? 1 - area / masks.length : area / masks.length;
        exactAnswer(ratio, ({ text }) => Math.abs(measure(text!) - expected) < 1e-10);
      }
      const series = generateQuestion("numberSeries", difficulty, randomSource(seed));
      if (!series.prompt.startsWith("What number comes next?")) continue;
      seen.add("grouped");
      const terms = series.prompt.match(/\d+/g)!.map(Number);
      const divider = terms[0] / terms[1];
      const multiplier = terms[2] / terms[1];
      const full = Math.floor(terms.length / 3);
      const middle = Array.from({ length: full }, (_, index) => terms[index * 3 + 1]);
      const differences = middle.slice(1).map((value, i) => value - middle[i]);
      const [a, b, c] = differences;
      const next = a === b && (c === undefined || b === c) ? middle.at(-1)! + a
        : c - b === b - a ? middle.at(-1)! + c + (c - b)
          : 2 * middle[full - 2] - middle[full - 4];
      const expected = [next * divider, terms[full * 3] / divider, terms[full * 3 + 1] * multiplier][terms.length % 3];
      exactAnswer(series, ({ text }) => Number(text) === expected);
    }
    assert.deepEqual([...seen].sort(), ["area", "grouped", "price", "recipe"]);
  }
});

test("Every level produces distinct and solvable figure variants", () => {
  for (const difficulty of difficultyLevels) {
    const fingerprints = new Map<string, Set<string>>();
    for (let seed = 0; seed < 300; seed++) {
      for (const family of ["figureComparison", "figureSeries", "matrix", "figureOdd"] as const) {
        const item = generateQuestion(family, difficulty, randomSource(seed));
        const frames = item.stimulus?.kind === "figures" ? item.stimulus.figures : [];
        const first = frames.find((figure) => figure !== null) ?? item.options[0].figure;
        if (!first || !("kind" in first)) continue;
        const keys = fingerprints.get(first.kind) ?? new Set<string>();
        fingerprints.set(first.kind, keys.add(item.fingerprint));
        if (first.kind === "blocks") {
          const stacks = frames.map((frame) => ofKind(frame, "blocks").stacks);
          const pairs = stacks.filter((left, i) => i % 2 === 0 && JSON.stringify(left) === JSON.stringify(stacks[i + 1]));
          exactAnswer(item, ({ text }) => Number(text) === pairs.length);
        }
        if (first.kind === "motifTile") {
          const lines = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8]];
          exactAnswer(item, ({ figure }) => {
            const grid = frames.map((tile) => ofKind(tile ?? figure, "motifTile"));
            const checks = [lines.slice(0, 3), lines.slice(3)].map((axis) => {
              const motifs = axis.map((line) => line.map((index) => grid[index].motif));
              const shades = axis.map((line) => line.map((index) => grid[index].shade));
              return {
                shapes: motifs.every((row) => new Set(row).size === 3 && row.every((shape) => motifs[0].includes(shape))),
                shades: shades.every((row) => new Set(row).size === 1)
                  || new Set(shades.map((row) => row.sort().join(","))).size === 1,
              };
            });
            return checks.some((check) => check.shapes) && checks.some((check) => check.shades);
          });
        }
        if (first.kind === "cornerTile" || first.kind === "compound") {
          const kind = first.kind;
          const earlier = ofKind(frames[2], kind);
          const later = ofKind(frames[3], kind);
          const last = ofKind(frames[4], kind);
          if (earlier.kind === "cornerTile" && later.kind === "cornerTile" && last.kind === "cornerTile") {
            exactAnswer(item, ({ figure }) => {
              const next = ofKind(figure, "cornerTile");
              const shades = frames.slice(0, 5).map((frame) => ofKind(frame, "cornerTile").shade);
              const shade = new Set(shades).size === 3 ? (last.shade + 1) % 3 : shades[3];
              return next.corner === (last.corner + later.corner - earlier.corner + 4) % 4
                && next.darkBackground === (last.darkBackground !== (earlier.darkBackground !== later.darkBackground))
                && next.line.startsWith("left") !== last.line.startsWith("left")
                && next.line.endsWith("dashed") === (last.line.endsWith("dashed") !==
                  (earlier.line.endsWith("dashed") !== later.line.endsWith("dashed")))
                && next.shade === shade;
            });
          }
          if (earlier.kind === "compound" && later.kind === "compound" && last.kind === "compound") {
            exactAnswer(item, ({ figure }) => {
              const next = ofKind(figure, "compound");
              return next.barTurn === (last.barTurn + later.barTurn - earlier.barTurn + 8) % 8
                && next.motifTurn === (last.motifTurn + later.motifTurn - earlier.motifTurn + 8) % 8;
            });
          }
        }
        if (first.kind === "stripedTile") {
          const features = item.options.map(({ figure }) => {
            const { markers: [[left], [right]], lines } = ofKind(figure, "stripedTile");
            const between = lines.filter((line) => left < line && line < right).length;
            return [lines.includes(left) || lines.includes(right), left >= lines[0] && right <= lines.at(-1)!, between > 0, between, lines.length];
          });
          const odd = item.options.filter((_, index) =>
            features[index].some((value, col) => {
              const other = features.filter((_, i) => i !== index).map((entry) => entry[col]);
              return new Set(other).size === 1 && other[0] !== value;
            }));
          assert.deepEqual(odd.map(({ id }) => id), [item.correctId]);
        }
      }
    }
    for (const kind of ["blocks", "compound", "cornerTile", "motifTile", "stripedTile"]) {
      assert.ok((fingerprints.get(kind)?.size ?? 0) >= 20, `Level ${difficulty}, ${kind}`);
    }
  }
});

test("New quantitative and queue formats are reachable and correctly scored on every level", () => {
  for (const difficulty of difficultyLevels) {
    const seen = new Set<string>();
    for (let seed = 0; seed < 100; seed++) {
      const ratio = generateQuestion("ratio", difficulty, randomSource(seed));
      const shares = ratio.prompt.match(/pays ([\d.]+)% of the cost and contributes \$([\d.]+)\. .* pays ([\d.]+)%\./);
      if (shares) {
        seen.add("shares");
        const [, paid, amount, other] = shares.map(Number);
        exactAnswer(ratio, ({ text }) => Number(text!.slice(1)) === amount * (100 - paid - other) / paid);
      }

      const problem = generateQuestion("wordProblem", difficulty, randomSource(seed));
      if (problem.prompt.startsWith("A bank charges a monthly fee")) {
        seen.add("fees");
        const rates = Array.from(problem.prompt.matchAll(/\$([\d]+\.\d{2})/g), (match) => Math.round(Number(match[1]) * 100));
        const periods = Array.from(problem.prompt.matchAll(/\b(\d+) months?\b/g), (match) => Number(match[1]));
        assert.equal(periods.reduce((sum, months) => sum + months, 0), 12);
        const later = periods.slice(1).reduce((sum, months, index) => sum + months * rates[index + 1], 0);
        exactAnswer(problem, ({ text }) => Math.round(Number(text!.slice(1)) * 100) === Math.abs(periods[0] * rates[0] - later));
      }
      const age = problem.prompt.match(/^(\w+) is (\d+) times as old as (\w+) now\. (?:In (\d+) years, \w+ will be|(\d+) years ago, \w+ was) (\d+) times as old as \w+\. How old is (\w+) now\?/);
      if (age) {
        seen.add("age");
        const [, older, current, , futureYears, pastYears, other, asked] = age;
        const elapsed = futureYears ? Number(futureYears) : -Number(pastYears);
        const youngerNow = (Number(other) - 1) * elapsed / (Number(current) - Number(other));
        exactAnswer(problem, ({ text }) => Number(text) === youngerNow * (asked === older ? Number(current) : 1));
      }

      const queue = generateQuestion("ordering", difficulty, randomSource(seed));
      if (!queue.prompt.includes("Which could be the order from first to last?")) continue;
      seen.add("queue");
      const lines = queue.prompt.split("\n\n")[1].split("\n");
      exactAnswer(queue, ({ text }) => {
        const order = text!.split(", ");
        const place = (name: string) => order.indexOf(name) + 1;
        return lines.every((line) => {
          const fixed = line.match(/^(\w+) stands (first|second|last)\.$/);
          if (fixed) return place(fixed[1]) === ({ first: 1, second: 2, last: order.length } as Record<string, number>)[fixed[2]];
          const relative = line.match(/^(\w+) stands (immediately|somewhere) before (\w+)\.$/);
          if (relative) return relative[2] === "immediately"
            ? place(relative[1]) + 1 === place(relative[3]) : place(relative[1]) < place(relative[3]);
          const between = line.match(/^(\w+) stands somewhere between (\w+) and (\w+)\.$/);
          if (between) {
            const bounds = [place(between[2]), place(between[3])];
            return place(between[1]) > Math.min(...bounds) && place(between[1]) < Math.max(...bounds);
          }
          const condition = line.match(/^If (\w+) is not first, (\w+) stands somewhere before (\w+)\.$/);
          assert.ok(condition);
          return place(condition[1]) === 1 || place(condition[2]) < place(condition[3]);
        });
      });
    }
    assert.deepEqual([...seen].sort(), ["age", "fees", "queue", "shares"]);
  }
});

test("Number blocks and figure gaps match the visible patterns on every level", () => {
  const repeats = <T>(values: T[], length: number) => values.every((value, i) => value === values[i % length]);
  const steps = (values: number[], modulus?: number) => values.slice(1).map((value, i) =>
    modulus ? (value - values[i] + modulus) % modulus : value - values[i]);
  for (const difficulty of difficultyLevels) {
    const seen = new Set<string>();
    for (let seed = 0; seed < 180; seed++) {
      const grid = generateQuestion("numberSeries", difficulty, randomSource(seed));
      if (grid.stimulus?.kind === "figures") {
        seen.add("numberGrid");
        const { values } = ofKind(grid.stimulus.figures[0], "numberGrid");
        assert.equal(values.filter((value) => value === null).length, 4);
        exactAnswer(grid, ({ figure }) => {
          const block = ofKind(figure, "numberGrid").values;
          let next = 0;
          const filled = values.map((value) => value ?? block[next++]!);
          const across = (fn: (start: number, end: number) => number) => [0, 1].every((col) =>
            new Set([0, 4, 8, 12].map((row) => fn(filled[row + col], filled[row + col + 2]))).size === 1);
          const down = (fn: (start: number, end: number) => number) => [0, 4].every((row) =>
            new Set([0, 1, 2, 3].map((col) => fn(filled[row + col], filled[row + col + 8]))).size === 1);
          const add = (a: number, b: number) => b - a;
          const multiply = (a: number, b: number) => b / a;
          return (across(add) && down(add)) || (difficulty === 4 && across(multiply) && down(multiply));
        });
      }
      const series = generateQuestion("figureSeries", difficulty, randomSource(seed));
      assert.equal(series.stimulus?.kind, "figures");
      const first = series.stimulus.figures[0];
      if (!first || !("kind" in first)) continue;
      const visible = series.stimulus.figures;
      if (first.kind === "beadCycle") {
        seen.add(first.kind);
        exactAnswer(series, ({ figure }) => {
          const frames = visible.map((frame) => ofKind(frame ?? figure, "beadCycle"));
          const opens = frames.map(({ open }) => open);
          return (repeats(steps(opens), 1) || repeats(opens, 3))
            && repeats(steps(frames.map(({ arrow }) => arrow), 4), 1)
            && repeats(steps(frames.map(({ start }) => start), first.beads), 1)
            && repeats(frames.map(({ band }) => band), 3);
        });
      } else if (first.kind === "borderedMotif") {
        seen.add(first.kind);
        exactAnswer(series, ({ figure }) => {
          const frames = visible.map((frame) => ofKind(frame ?? figure, "borderedMotif"));
          const outlines = frames.map(({ frame }) => frame);
          const alternating = repeats(outlines, 2);
          const threeFrames = new Set(outlines.slice(0, 3)).size === 3 && repeats(outlines, 3);
          const pairedFrames = new Set(outlines.slice(0, 4)).size === 2 && repeats(outlines, 4)
            && ((outlines[0] === outlines[1] && outlines[2] === outlines[3])
              || (outlines[1] === outlines[2] && outlines[0] === outlines[3]));
          return (alternating || threeFrames || pairedFrames)
            && repeats(steps(frames.map(({ turn }) => turn), 4), 2)
            && repeats(steps(frames.map(({ bar }) => bar)), 2);
        });
      }
    }
    assert.deepEqual([...seen].sort(), ["beadCycle", "borderedMotif", "numberGrid"]);
  }
});
