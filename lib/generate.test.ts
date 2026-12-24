import assert from "node:assert/strict";
import { test } from "node:test";
import { families, familyKeys } from "./catalog.ts";
import type { Difficulty, Figure, GridFigure, Question } from "./catalog.ts";
import { buildQuestions, generateQuestion, mockSlots, randomSource } from "./generate.ts";

function visualKey(figure: Figure) {
  if ("outer" in figure) return `${figure.outer}/${figure.inner}`;
  return figure.cells.map((cell) => [cell % 3 - 1, Math.floor(cell / 3) - 1].join(",")).sort().join(";");
}

function transformationSolutions(question: Question) {
  assert.equal(question.stimulus?.kind, "figures");
  if (question.stimulus?.kind !== "figures") return [];
  const original = question.stimulus.figures[0]!;
  const points = original.cells.map((cell) => [cell % 3 - 1, Math.floor(cell / 3) - 1]);
  const key = (transform: (x: number, y: number) => [number, number]) => points.map(([x, y]) => transform(x, y).join(",")).sort().join(";");
  const possibilities = question.family === "reflection"
    ? [key((x, y) => [-x, y])]
    : [key((x, y) => [-y, x]), key((x, y) => [-x, -y]), key((x, y) => [y, -x])];
  return question.options.filter((option) => possibilities.includes(visualKey(option.figure!))).map((option) => option.id);
}

for (const family of familyKeys()) {
  test(`${family}: deterministic, five different options and an actionable answer`, () => {
    for (let seed = 0; seed < 1000; seed++) {
      const difficulty = (seed % 3 + 1) as Difficulty;
      const result = generateQuestion(family, difficulty, randomSource(seed));
      assert.deepEqual(result, generateQuestion(family, difficulty, randomSource(seed)));
      assert.equal(result.options.length, 5);
      assert.equal(new Set(result.options.map((option) => option.figure ? visualKey(option.figure) : option.text?.normalize("NFKC").trim().toLowerCase())).size, 5);
      const keyed = result.options.filter((option) => option.id === result.correctId);
      assert.equal(keyed.length, 1);
      assert.ok(result.hint && result.explanation);
      if (family === "rotation" || family === "reflection") assert.deepEqual(transformationSolutions(result), [result.correctId]);
      if (family === "figureOdd") {
        const matching: string[] = [];
        const different: string[] = [];
        for (const option of result.options) {
          assert.ok(option.figure && "outer" in option.figure);
          const group = option.figure.outer === option.figure.inner ? matching : different;
          group.push(option.id);
        }
        assert.deepEqual([matching.length, different.length].sort(), [1, 4]);
        assert.deepEqual(matching.length === 1 ? matching : different, [result.correctId]);
      }
      if (family === "comparison") assert.ok(result.prompt.includes(`“${keyed[0].text}”`));
      if (family === "arithmetic") {
        const expression = result.prompt.match(/satisfies (\d+)x \+ (\d+) = (\d+)/u);
        const product = result.prompt.match(/is (\d+) \+ (\d+) × (\d+)/u);
        const fraction = result.prompt.match(/is (\d+)\/(\d+) of (\d+), plus (\d+)/u);
        const answer = Number(keyed[0].text);
        if (expression) assert.equal(Number(expression[1]) * answer + Number(expression[2]), Number(expression[3]));
        else if (product) assert.equal(answer - Number(product[1]), Number(product[2]) * Number(product[3]));
        else if (fraction) assert.equal((answer - Number(fraction[4])) * Number(fraction[2]), Number(fraction[1]) * Number(fraction[3]));
        else assert.fail("Unrecognized arithmetic prompt");
      }
    }
  });
}

function positionParts(grid: GridFigure) {
  const corner = grid.cells.find((cell) => [0, 2, 6, 8].includes(cell));
  const edge = grid.cells.find((cell) => [1, 3, 5, 7].includes(cell));
  assert.ok(corner !== undefined && edge !== undefined);
  assert.equal(grid.cells.length, 2);
  return [corner, edge];
}

test("Two-rule patterns require both positions and agree with the visible frames", () => {
  for (const family of ["figureSeries", "matrix"] as const) {
    for (let seed = 0; seed < 1000; seed++) {
      const { stimulus, options, correctId } = generateQuestion(family, 3, randomSource(seed));
      assert.equal(stimulus?.kind, "figures");
      const frames = stimulus.figures.slice(0, -1).map((grid) => positionParts(grid!));
      let expected: number[];
      if (family === "figureSeries") {
        assert.deepEqual(frames[0], frames[4]);
        assert.notDeepEqual(frames[0], frames[1]);
        expected = frames[1];
      } else {
        assert.equal(frames[0].filter((value, i) => value === frames[1][i]).length, 1);
        assert.equal(frames[0].filter((value, i) => value === frames[3][i]).length, 1);
        expected = frames[0].map((value, i) => value === frames[1][i] ? frames[7][i] : frames[5][i]);
      }
      const choices = options.map((option) => {
        assert.ok(option.figure && "cells" in option.figure);
        return { id: option.id, parts: positionParts(option.figure) };
      });
      assert.deepEqual(choices.filter(({ parts }) => parts.every((cell, i) => cell === expected[i])).map(({ id }) => id), [correctId]);
      assert.ok(choices.some(({ parts }) => parts[0] === expected[0] && parts[1] !== expected[1]));
      assert.ok(choices.some(({ parts }) => parts[0] !== expected[0] && parts[1] === expected[1]));
    }
  }
});

test("Reverse percentage questions ask for the original price", () => {
  for (let seed = 0; seed < 1000; seed++) {
    const item = generateQuestion("ratio", 3, randomSource(seed));
    const values = item.prompt.match(/After a (\d+)% discount, an item costs \$(\d+)\./u);
    assert.ok(values);
    const percent = Number(values[1]);
    const reduced = Number(values[2]);
    assert.deepEqual(item.options.filter((option) => Number(option.text) * (100 - percent) === reduced * 100).map((option) => option.id), [item.correctId]);
  }
});

test("Mock uses 50 different questions, the area quotas and every family", () => {
  for (let seed = 0; seed < 120; seed++) {
    const rng = randomSource(seed);
    const result = buildQuestions(mockSlots(rng), rng, new Set());
    assert.equal(result.questions.length, 50);
    assert.equal(new Set(result.questions.map((question) => question.fingerprint)).size, 50);
    assert.deepEqual(new Set(result.questions.map((question) => question.family)), new Set(familyKeys()));
    const quotas = Object.groupBy(result.questions, (question) => families[question.family].area);
    assert.deepEqual([quotas.verbal?.length, quotas.math?.length, quotas.spatial?.length], [17, 17, 16]);
  }
});

test("Repeat uses a different item and does not duplicate within a drill", () => {
  const prior = generateQuestion("completion", 1, randomSource(21));
  const result = buildQuestions(Array.from({ length: 5 }, () => ({ family: "completion", difficulty: 1 })), randomSource(21), new Set(), new Set([prior.fingerprint]));
  const keys = result.questions.map(({ fingerprint }) => fingerprint);
  assert.equal(new Set(keys).size, 5);
  assert.ok(!keys.includes(prior.fingerprint));
});

test("Repeated standard sentence drills draw at least 60 different prompts", () => {
  const slots = Array.from({ length: 10 }, () => ({ family: "completion", difficulty: 2 }) as const);
  let recent = new Set<string>();
  for (let seed = 0; seed < 6; seed++) {
    const result = buildQuestions(slots, randomSource(seed), recent);
    assert.equal(result.repeated, 0);
    recent = new Set([...result.questions.map((question) => question.fingerprint), ...recent]);
  }
  assert.equal(recent.size, 60);
});
