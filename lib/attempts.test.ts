import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { openAttempts } from "./attempts.ts";
import type { Question } from "./catalog.ts";

test("Drill pauses the timer during feedback, stays private and ignores duplicate submissions", () => {
  const store = openAttempts(":memory:");
  try {
    const initial = store.start("test-browser", { mode: "drill", target: "arithmetic", count: 5, durationMs: 90_000, difficulty: 2 }, { seed: 1, now: 1_000 });
    assert.equal(initial.phase, "question");
    assert.ok(!("correctId" in initial.question));
    assert.ok(!("explanation" in initial.question));
    assert.equal(initial.hint, null);
    const hinted = store.move("test-browser", { id: initial.id, position: 0, intent: "hint" }, 5_000);
    assert.equal(hinted?.phase, "question");
    assert.ok(hinted.hint);
    const feedback = store.move("test-browser", { id: initial.id, position: 0, intent: "answer", selectedId: "0" }, 11_000);
    assert.equal(feedback?.phase, "feedback");
    assert.equal(feedback.remainingMs, 80_000);
    assert.equal(feedback.feedback?.elapsedMs, 10_000);
    assert.equal(feedback.feedback?.hinted, true);
    assert.deepEqual(store.move("test-browser", { id: initial.id, position: 0, intent: "answer", selectedId: "1" }, 99_000), { ...feedback, serverNow: 99_000 });
    const next = store.move("test-browser", { id: initial.id, position: 0, intent: "next" }, 121_000);
    assert.equal(next?.phase, "question");
    assert.equal(next.position, 1);
    assert.equal(next.remainingMs, 80_000);
    assert.equal(store.get("test-browser", initial.id, 121_500)?.endedAt, null);
    assert.equal(store.get("test-browser", initial.id, 201_000)?.reason, "timeout");
  } finally {
    store.close();
  }
});

test("Mock keeps the selected difficulty for all 50 questions and mixes levels by default", () => {
  const store = openAttempts(":memory:");
  try {
    for (const difficulty of [undefined, 1, 2, 3, 4] as const) {
      const started = store.start("test-browser", { mode: "mock", difficulty }, { now: 0, seed: 44 });
      assert.equal(started.durationMs, 900_000);
      const review = store.get("test-browser", started.id, 900_000);
      assert.equal(review?.phase, "review");
      assert.equal(review.answers.length, 50);
      const levels = new Set(review.answers.map(({ question }) => question.difficulty));
      assert.deepEqual(levels, new Set(difficulty === undefined ? [1, 2, 3, 4] : [difficulty]));
    }
  } finally {
    store.close();
  }
});

test("Mock retains ordering after reopening, expires once and scores only submitted answers", () => {
  const directory = mkdtempSync(join(tmpdir(), "ccat-store-"));
  const file = join(directory, "test.sqlite");
  try {
    const creator = openAttempts(file);
    const started = creator.start("test-browser", { mode: "mock" }, { now: 10_000, seed: 44 });
    assert.equal(started.phase, "question");
    const id = started.id;
    assert.equal(creator.get("other-browser", id), null);
    assert.equal(creator.move("other-browser", { id, position: 0, intent: "skip" }), null);
    assert.deepEqual(creator.history("other-browser"), []);
    assert.equal(creator.move("test-browser", { id, position: 0, intent: "hint" }, 10_000)?.summary.hinted, 0);
    creator.close();
    const raw = new DatabaseSync(file, { readOnly: true });
    const snapshots = raw.prepare("SELECT item FROM answers WHERE attempt_id = ? ORDER BY position").all(id).map((row) => JSON.parse(row.item as string) as Question);
    raw.close();
    const store = openAttempts(file);
    try {
      assert.deepEqual(store.get("test-browser", id, 10_002), { ...started, remainingMs: 899_998, serverNow: 10_002 });
      for (let position = 0; position < 37; position++) {
        const question = snapshots[position];
        const intent = position >= 34 ? "skip" : "answer";
        const selectedId = position < 24 ? question.correctId : question.options.find((item) => item.id !== question.correctId)!.id;
        const next = store.move("test-browser", { id, position, intent, selectedId }, 10_000 + (position + 1) * 2_000);
        assert.equal(next?.phase, "question");
        assert.equal(next.position, position + 1);
        assert.ok(!("correctId" in next.question));
      }
      const expired = store.move("test-browser", { id, position: 37, intent: "answer", selectedId: snapshots[37].correctId }, 910_000);
      assert.equal(expired?.phase, "review");
      assert.equal(expired.reason, "timeout");
      assert.equal(expired.endedAt, 910_000);
      assert.equal(expired.summary.correct, 24);
      assert.equal(expired.summary.wrong, 10);
      assert.equal(expired.summary.skipped, 3);
      assert.equal(expired.summary.unanswered + expired.summary.unseen, 13);
      assert.equal(expired.summary.answered, 34);
      assert.deepEqual(expired.answers.map((answer) => answer.question), snapshots);
      assert.deepEqual(store.get("test-browser", id, 920_000), expired);
      assert.equal(store.history("test-browser", 925_000).length, 1);
    } finally {
      store.close();
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
