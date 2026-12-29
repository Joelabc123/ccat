import assert from "node:assert/strict";
import { test } from "node:test";
import { difficultyLevels, families, familyKeys } from "./catalog.ts";
import type { Figure, GridFigure, Question } from "./catalog.ts";
import { buildQuestions, generateQuestion, mockSlots, randomSource } from "./generate.ts";

function visualKey(figure: Figure) {
  if ("kind" in figure) return JSON.stringify(figure);
  if ("outer" in figure) return [figure.outer, figure.middle, figure.inner].filter(Boolean).join("/");
  return [...figure.cells].sort((a, b) => a - b).join(",");
}

function transformationSolutions(question: Question) {
  assert.equal(question.stimulus?.kind, "figures");
  if (question.stimulus?.kind !== "figures") return [];
  const original = question.stimulus.figures[0];
  assert.ok(original && "cells" in original);
  const size = original.size ?? 3;
  const last = size - 1;
  const points = original.cells.map((cell) => [cell % size, Math.floor(cell / size)]);
  const key = (transform: (x: number, y: number) => [number, number]) => visualKey({
    cells: points.map(([x, y]) => {
      const [column, row] = transform(x, y);
      return row * size + column;
    }),
  });
  const turns = [
    (x: number, y: number): [number, number] => [last - y, x],
    (x: number, y: number): [number, number] => [last - x, last - y],
    (x: number, y: number): [number, number] => [y, last - x],
  ];
  const angle = question.prompt.match(/(90|180|270)°/);
  const rotate = angle && turns[Number(angle[1]) / 90 - 1];
  const possibilities = rotate ? [key((x, y) => {
    const [column, row] = rotate(x, y);
    return question.family === "reflection" ? [last - column, row] : [column, row];
  })] : question.family === "reflection" ? [key((x, y) => [last - x, y])] : turns.map(key);
  return question.options.filter((option) => possibilities.includes(visualKey(option.figure!))).map((option) => option.id);
}

for (const family of familyKeys()) {
  test(`${family}: deterministic, distinct options and an actionable answer`, () => {
    for (let seed = 0; seed < 1000; seed++) {
      const difficulty = difficultyLevels[seed % difficultyLevels.length];
      const result = generateQuestion(family, difficulty, randomSource(seed));
      assert.deepEqual(result, generateQuestion(family, difficulty, randomSource(seed)));
      const expectedChoices = result.prompt.includes("true, false, or uncertain") ? 3 : 5;
      assert.equal(result.options.length, expectedChoices);
      assert.equal(new Set(result.options.map((option) => option.figure ? visualKey(option.figure) : option.text?.normalize("NFKC").trim().toLowerCase())).size, expectedChoices);
      const keyed = result.options.filter((option) => option.id === result.correctId);
      assert.equal(keyed.length, 1);
      assert.ok(result.hint && result.explanation);
      if (family === "rotation" || family === "reflection") assert.deepEqual(transformationSolutions(result), [result.correctId]);
      if (family === "figureOdd") {
        const matching: string[] = [];
        const different: string[] = [];
        for (const option of result.options) {
          assert.ok(option.figure);
          if ("kind" in option.figure) {
            if (option.figure.kind === "capsule" || option.figure.kind === "stripedTile") continue;
            assert.equal(option.figure.kind, "split");
            const side = option.figure.side;
            const count = result.options.filter(({ figure }) => figure && "kind" in figure && figure.kind === "split" && figure.side === side).length;
            assert.equal(count, option.id === result.correctId ? 1 : 4);
            continue;
          }
          assert.ok("outer" in option.figure);
          const group = option.figure.outer === option.figure.inner || option.figure.middle === option.figure.inner ? matching : different;
          group.push(option.id);
        }
        if (matching.length + different.length === 0) continue;
        assert.deepEqual([matching.length, different.length].sort(), [1, 4]);
        assert.deepEqual(matching.length === 1 ? matching : different, [result.correctId]);
      }
      if (family === "comparison") {
        if (result.stimulus) {
          assert.equal(result.stimulus?.kind, "table");
          assert.equal(Number(keyed[0].text), result.stimulus.rows.filter(([, left, right]) => left === right).length);
        } else {
          assert.ok(result.prompt.includes(`“${keyed[0].text}”`));
        }
      }
      if (family === "arithmetic") {
        const expression = result.prompt.match(/satisfies (\d+)x \+ (\d+) = (\d+)/u);
        const product = result.prompt.match(/is (\d+) \+ (\d+) × (\d+)/u);
        const fraction = result.prompt.match(/is (\d+)\/(\d+) of (\d+), plus (\d+)/u);
        const answer = Number(keyed[0].text);
        const multistep = result.prompt.match(/satisfies (\d+)\(x − (\d+)\) \+ (\d+) = (\d+)x \+ (\d+)/u);
        if (multistep) {
          const [, left, inner, total, right, add] = multistep.map(Number);
          assert.equal(left * (answer - inner) + total, right * answer + add);
        } else if (expression) assert.equal(Number(expression[1]) * answer + Number(expression[2]), Number(expression[3]));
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
    let gridCount = 0;
    for (let seed = 0; seed < 1000; seed++) {
      const { stimulus, options, correctId } = generateQuestion(family, 3, randomSource(seed));
      assert.equal(stimulus?.kind, "figures");
      const firstFigure = stimulus.figures.find((figure) => figure !== null);
      if (firstFigure && "kind" in firstFigure) continue;
      gridCount++;
      const frames = stimulus.figures.slice(0, -1).map((grid) => {
        assert.ok(grid && "cells" in grid);
        return positionParts(grid);
      });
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
    assert.ok(gridCount > 0);
  }
});

test("Reverse percentage questions ask for the original price", () => {
  let checked = 0;
  for (let seed = 0; seed < 1000; seed++) {
    const item = generateQuestion("ratio", 3, randomSource(seed));
    const values = item.prompt.match(/After a (\d+)% discount, an item costs \$(\d+)\./u);
    if (!values) {
      const average = item.prompt.match(/After a (\d+)% discount on each of (\d+) items, a shopper pays \$(\d+)/u);
      if (average) {
        const [, percent, count, paid] = average.map(Number);
        assert.deepEqual(item.options.filter((option) => Number(option.text) * count * (100 - percent) === paid * 100).map((option) => option.id), [item.correctId]);
      } else {
        const reverse = item.prompt.match(/(\d+) is (\d+)% of what number/u);
        if (!reverse) continue;
        assert.equal(Number(item.options.find(({ id }) => id === item.correctId)?.text), Number(reverse[1]) * 100 / Number(reverse[2]));
      }
      continue;
    }
    checked++;
    const percent = Number(values[1]);
    const reduced = Number(values[2]);
    assert.deepEqual(item.options.filter((option) => Number(option.text) * (100 - percent) === reduced * 100).map((option) => option.id), [item.correctId]);
  }
  assert.ok(checked > 0);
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

test("Every family supports a ten-question extra-hard drill and excludes a previously seen question", () => {
  for (const family of familyKeys()) {
    for (let seed = 0; seed < 30; seed++) {
      const rng = randomSource(seed);
      const prior = generateQuestion(family, 4, rng);
      const slots = Array.from({ length: 10 }, () => ({ family, difficulty: 4 as const }));
      const { questions } = buildQuestions(slots, rng, new Set(), new Set([prior.fingerprint]));
      assert.equal(new Set(questions.map(({ fingerprint }) => fingerprint)).size, 10);
      assert.ok(questions.every((item) => item.family === family && item.difficulty === 4 && item.fingerprint !== prior.fingerprint));
    }
  }
});

test("Extra-hard matrices keep exactly the marks that appear in only one source grid", () => {
  for (let seed = 0; seed < 60; seed++) {
    const item = generateQuestion("matrix", 4, randomSource(seed));
    assert.equal(item.stimulus?.kind, "figures");
    const firstFigure = item.stimulus.figures.find((figure) => figure !== null);
    if (firstFigure && "kind" in firstFigure) continue;
    const [left, middle] = item.stimulus.figures.slice(6, 8);
    assert.ok(left && "cells" in left && middle && "cells" in middle);
    const expected = [...left.cells, ...middle.cells].filter((cell) => left.cells.includes(cell) !== middle.cells.includes(cell));
    assert.deepEqual(item.options.filter(({ figure }) => figure && visualKey(figure) === visualKey({ cells: expected })).map(({ id }) => id), [item.correctId]);
  }
});

test("Sector sequences continue both visible motions and keep the two shades distinct", () => {
  for (const difficulty of difficultyLevels) {
    let checked = 0;
    for (let seed = 0; seed < 100; seed++) {
      const item = generateQuestion("figureSeries", difficulty, randomSource(seed));
      assert.equal(item.stimulus?.kind, "figures");
      const [first, second] = item.stimulus.figures;
      if (!first || !("kind" in first) || first.kind !== "sectors") continue;
      assert.ok(second && "kind" in second && second.kind === "sectors");
      checked++;
      const darkStep = second.dark - first.dark;
      const lightStep = second.light - first.light;
      const frames = item.stimulus.figures;
      for (const [i, frame] of frames.slice(0, -1).entries()) {
        assert.ok(frame && "kind" in frame && frame.kind === "sectors");
        assert.notEqual(frame.dark, frame.light);
        assert.equal((frame.dark - first.dark - i * darkStep) % 8 === 0, true);
        assert.equal((frame.light - first.light - i * lightStep) % 8 === 0, true);
      }
      const last = frames.at(-2);
      assert.ok(last && "kind" in last && last.kind === "sectors");
      const solutions = item.options.filter(({ figure }) => {
        assert.ok(figure && "kind" in figure && figure.kind === "sectors");
        assert.notEqual(figure.dark, figure.light);
        return (figure.dark - last.dark - darkStep) % 8 === 0 && (figure.light - last.light - lightStep) % 8 === 0;
      });
      assert.deepEqual(solutions.map(({ id }) => id), [item.correctId]);
    }
    assert.ok(checked > 0);
  }
});

test("Symbol matrices require the missing rotations and shades independently", () => {
  for (const difficulty of difficultyLevels) {
    let checked = 0;
    for (let seed = 0; seed < 100; seed++) {
      const item = generateQuestion("matrix", difficulty, randomSource(seed));
      assert.equal(item.stimulus?.kind, "figures");
      const first = item.stimulus.figures[0];
      if (!first || !("kind" in first) || first.kind !== "symbols") continue;
      checked++;
      const visible = item.stimulus.figures.slice(0, -1).map((tile) => {
        assert.ok(tile && "kind" in tile && tile.kind === "symbols");
        return tile.symbols;
      });
      const expected = first.symbols.map(({ shape }, i) => ({
        shape,
        turn: (2 * visible[7][i].turn - visible[6][i].turn + 4) % 4,
        shade: (2 * visible[5][i].shade - visible[2][i].shade + 3) % 3,
      }));
      const solutions = item.options.filter(({ figure }) => figure && "kind" in figure && figure.kind === "symbols" && visualKey(figure) === visualKey({ kind: "symbols", symbols: expected }));
      assert.deepEqual(solutions.map(({ id }) => id), [item.correctId]);
    }
    assert.ok(checked > 0);
  }
});

test("New spatial motifs each have one solution at every difficulty", () => {
  for (const difficulty of difficultyLevels) {
    const seen = new Set<string>();
    for (let seed = 0; seed < 100; seed++) {
      for (const family of ["figureSeries", "matrix", "figureOdd"] as const) {
        const { options, correctId, stimulus } = generateQuestion(family, difficulty, randomSource(seed));
        const first = options[0].figure;
        if (!first || !("kind" in first)) continue;
        if (first.kind === "rails") {
          seen.add(first.kind);
          assert.equal(stimulus?.kind, "figures");
          const previousPhase = stimulus.figures[2];
          assert.ok(previousPhase && "kind" in previousPhase && previousPhase.kind === "rails");
          const expected = previousPhase.slots.map((fill, slot) => {
            const flip = slot < 3 ? difficulty >= 3 : difficulty === 4;
            return !flip || fill === "empty" ? fill : fill === "open" ? "filled" : "open";
          });
          assert.deepEqual(options.filter(({ figure }) => figure && "kind" in figure && figure.kind === "rails"
            && figure.slots.every((fill, i) => fill === expected[i])).map(({ id }) => id), [correctId]);
        }
        if (first.kind === "cornerArc") {
          seen.add(first.kind);
          assert.equal(stimulus?.kind, "figures");
          const [left, middle] = stimulus.figures.slice(6, 8);
          assert.ok(left && "kind" in left && left.kind === "cornerArc");
          assert.ok(middle && "kind" in middle && middle.kind === "cornerArc");
          const expected = { ...left, corner: (2 * middle.corner - left.corner + 4) % 4, size: (2 * middle.size - left.size + 3) % 3 };
          assert.deepEqual(options.filter(({ figure }) => figure && visualKey(figure) === visualKey(expected)).map(({ id }) => id), [correctId]);
        }
        if (first.kind === "capsule") {
          seen.add(first.kind);
          const rules = options.map(({ id, figure }) => {
            assert.ok(figure && "kind" in figure && figure.kind === "capsule");
            const insideFilled = figure.fill === "inner";
            const circleFilled = insideFilled === (figure.inner === "circle");
            const holds = [
              insideFilled || figure.fill === "outer",
              figure.inner !== figure.outer,
              insideFilled === figure.pointsLeft,
              circleFilled === figure.pointsLeft,
            ][difficulty - 1];
            return { id, holds };
          });
          assert.deepEqual(rules.filter(({ holds }) => rules.filter((rule) => rule.holds === holds).length === 1).map(({ id }) => id), [correctId]);
        }
      }
    }
    assert.deepEqual([...seen].sort(), ["capsule", "cornerArc", "rails"]);
  }
});
