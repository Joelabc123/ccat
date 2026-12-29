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
    for (let seed = 0; seed < 200; seed++) {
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
