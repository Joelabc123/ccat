import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { families, familyKeys, isArea, isDifficulty, isFamily } from "./catalog.ts";
import type { AnswerReview, AttemptSummary, AttemptView, Difficulty, Family, Mode, Outcome, PublicQuestion, Question, Summary } from "./catalog.ts";
import { buildQuestions, mockSlots, mockVersion, randomSource } from "./generate.ts";

type AttemptRow = {
  id: string;
  browser_id: string;
  mode: Mode;
  target: string;
  version: string;
  language: string;
  duration_ms: number;
  started_at: number;
  deadline_at: number | null;
  remaining_ms: number;
  ended_at: number | null;
  reason: AttemptSummary["reason"];
  position: number;
  repeated: number;
};

type AnswerRow = {
  position: number;
  item: string;
  shown_at: number | null;
  elapsed_ms: number | null;
  selected_id: string | null;
  outcome: Outcome | null;
  hinted: number;
};

export type Start = { mode: "mock"; difficulty?: Difficulty } | { mode: "drill"; target: string; count: number; durationMs: number; difficulty: Difficulty; excludeAttempt?: string; excludePosition?: number };
export type Move = { id: string; position: number; intent: "answer" | "skip" | "hint" | "next" | "finish"; selectedId?: string };

export class InputError extends Error {}

type SummaryRow = Pick<AnswerRow, "outcome" | "elapsed_ms" | "hinted">;

export function summarize(answers: SummaryRow[]): Summary {
  const count = (value: Outcome) => answers.filter((answer) => answer.outcome === value).length;
  const correct = count("correct");
  const wrong = count("wrong");
  const durations = answers.filter((answer) => answer.outcome === "correct" || answer.outcome === "wrong").map((answer) => answer.elapsed_ms ?? 0).sort((a, b) => a - b);
  const mid = Math.floor(durations.length / 2);
  return {
    total: answers.length,
    correct, wrong, answered: correct + wrong,
    skipped: count("skipped"), unseen: count("unseen"), unanswered: count("unanswered"),
    hinted: answers.filter((answer) => answer.hinted).length,
    medianMs: durations.length ? (durations[mid] + durations[Math.floor((durations.length - 1) / 2)]) / 2 : null,
  };
}

function metadata(row: AttemptRow, answers: SummaryRow[]): AttemptSummary {
  return {
    id: row.id, mode: row.mode, target: row.target, language: row.language, version: row.version,
    durationMs: row.duration_ms, startedAt: row.started_at, endedAt: row.ended_at, reason: row.reason,
    repeated: row.repeated, summary: summarize(answers),
  };
}

function review(row: AnswerRow): AnswerReview {
  return {
    position: row.position, question: JSON.parse(row.item) as Question,
    selectedId: row.selected_id, elapsedMs: row.elapsed_ms, hinted: Boolean(row.hinted),
    outcome: row.outcome ?? "unseen",
  };
}

function publicQuestion(question: Question): PublicQuestion {
  return {
    prompt: question.prompt, stimulus: question.stimulus, family: question.family,
    difficulty: question.difficulty, version: question.version,
    options: question.options.map(({ id, text, figure }) => ({ id, text, figure })),
  };
}

export function openAttempts(path: string) {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS attempts (
      id TEXT PRIMARY KEY, browser_id TEXT NOT NULL, mode TEXT NOT NULL, target TEXT NOT NULL, version TEXT NOT NULL, language TEXT NOT NULL,
      duration_ms INTEGER NOT NULL, started_at INTEGER NOT NULL, deadline_at INTEGER,
      remaining_ms INTEGER NOT NULL, ended_at INTEGER, reason TEXT, position INTEGER NOT NULL DEFAULT 0,
      repeated INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS answers (
      attempt_id TEXT NOT NULL REFERENCES attempts(id), position INTEGER NOT NULL,
      family TEXT NOT NULL, fingerprint TEXT NOT NULL, item TEXT NOT NULL,
      shown_at INTEGER, elapsed_ms INTEGER, selected_id TEXT, outcome TEXT, hinted INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (attempt_id, position)
    );
    CREATE INDEX IF NOT EXISTS answers_recent ON answers(family, shown_at DESC);
    CREATE INDEX IF NOT EXISTS attempts_recent ON attempts(browser_id, started_at DESC);
  `);

  function transaction<T>(callback: () => T): T {
    db.exec("BEGIN IMMEDIATE");
    try {
      const result = callback();
      db.exec("COMMIT");
      return result;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }

  const find = (browser: string, id: string) => db.prepare("SELECT * FROM attempts WHERE browser_id = ? AND id = ?").get(browser, id) as AttemptRow | undefined;
  const allAnswers = (id: string) => db.prepare("SELECT position, item, shown_at, elapsed_ms, selected_id, outcome, hinted FROM answers WHERE attempt_id = ? ORDER BY position").all(id) as AnswerRow[];
  const summaries = (id: string) => db.prepare("SELECT outcome, elapsed_ms, hinted FROM answers WHERE attempt_id = ?").all(id) as SummaryRow[];
  const maxPosition = (id: string) => Number(db.prepare("SELECT MAX(position) AS position FROM answers WHERE attempt_id = ?").get(id)?.position);

  function close(row: AttemptRow, time: number, reason: NonNullable<AttemptRow["reason"]>) {
    db.prepare(`
      UPDATE answers
      SET outcome = CASE WHEN shown_at IS NULL THEN 'unseen' ELSE 'unanswered' END,
          elapsed_ms = CASE WHEN shown_at IS NULL THEN NULL ELSE MAX(0, ? - shown_at) END
      WHERE attempt_id = ? AND outcome IS NULL
    `).run(time, row.id);
    db.prepare("UPDATE attempts SET ended_at = ?, reason = ?, deadline_at = NULL WHERE id = ?").run(time, reason, row.id);
    return find(row.browser_id, row.id)!;
  }

  function expire(row: AttemptRow, now: number) {
    return row.ended_at === null && row.deadline_at !== null && now >= row.deadline_at
      ? close(row, row.deadline_at, "timeout") : row;
  }

  function view(row: AttemptRow, now: number): AttemptView {
    const answers = allAnswers(row.id);
    const base = metadata(row, answers);
    if (row.ended_at !== null) return { ...base, phase: "review", answers: answers.map(review) };
    const current = review(answers[row.position]);
    const feedback = row.mode === "drill" && answers[row.position].outcome ? current : null;
    return {
      ...base, phase: feedback ? "feedback" : "question",
      serverNow: now, position: row.position,
      remainingMs: row.deadline_at === null ? row.remaining_ms : Math.max(0, row.deadline_at - now),
      question: publicQuestion(current.question), hint: current.hinted ? current.question.hint : null, feedback,
    };
  }

  function recentKeys(browser: string, kinds: Family[]) {
    const statement = db.prepare(`
      SELECT fingerprint FROM answers JOIN attempts ON attempts.id = answers.attempt_id
      WHERE browser_id = ? AND family = ? AND shown_at IS NOT NULL
      GROUP BY fingerprint ORDER BY MAX(shown_at) DESC, fingerprint LIMIT 256
    `);
    return new Set(kinds.flatMap((kind) => statement.all(browser, kind).map((row) => row.fingerprint as string)));
  }

  function start(browser: string, input: Start, options?: { seed?: number; now?: number }): AttemptView {
    return transaction(() => {
      const id = randomUUID();
      const rng = randomSource(options?.seed ?? parseInt(id.slice(0, 8), 16));
      let slots: ReturnType<typeof mockSlots>;
      let durationMs = 900_000;
      let target = "mixed";
      const excluded = new Set<string>();
      if (input.mode === "mock") {
        if (input.difficulty !== undefined && !isDifficulty(input.difficulty)) throw new InputError("Die Schwierigkeit ist ungültig.");
        slots = mockSlots(rng, input.difficulty);
      } else {
        const { count, difficulty, excludeAttempt, excludePosition } = input;
        target = input.target;
        durationMs = input.durationMs;
        if ((!isArea(target) && !isFamily(target)) || ![5, 10].includes(count) ||
          !Number.isInteger(durationMs) || durationMs < 30_000 || durationMs > 30 * 60_000 || !isDifficulty(difficulty)) {
          throw new InputError("Die Einstellungen für die Übung sind ungültig.");
        }
        if (excludeAttempt && Number.isInteger(excludePosition)) {
          const previous = db.prepare("SELECT fingerprint FROM answers JOIN attempts ON attempts.id = answers.attempt_id WHERE browser_id = ? AND attempt_id = ? AND answers.position = ?").get(browser, excludeAttempt, excludePosition!);
          if (previous) excluded.add(previous.fingerprint as string);
        }
        const available = isFamily(target) ? [target] : familyKeys().filter((key) => families[key].area === target);
        const first = rng.shuffle(available);
        slots = Array.from({ length: count }, (_, i) => ({ family: first[i] ?? rng.pick(available), difficulty }));
      }
      const { questions, repeated } = buildQuestions(slots, rng, recentKeys(browser, [...new Set(slots.map((slot) => slot.family))]), excluded);
      const now = options?.now ?? Date.now();
      db.prepare(`
        INSERT INTO attempts
        (id, browser_id, mode, target, version, language, duration_ms, started_at, deadline_at, remaining_ms, repeated)
        VALUES (?, ?, ?, ?, ?, 'en', ?, ?, ?, ?, ?)
      `).run(id, browser, input.mode, target, input.mode === "mock" ? mockVersion : "1", durationMs, now, now + durationMs, durationMs, repeated);
      const insert = db.prepare("INSERT INTO answers (attempt_id, position, family, fingerprint, item, shown_at) VALUES (?, ?, ?, ?, ?, ?)");
      for (const [position, question] of questions.entries()) {
        insert.run(id, position, question.family, question.fingerprint, JSON.stringify(question), position === 0 ? now : null);
      }
      return view(find(browser, id)!, now);
    });
  }

  function get(browser: string, id: string, now = Date.now()) {
    return transaction(() => {
      const row = find(browser, id);
      return row ? view(expire(row, now), now) : null;
    });
  }

  function advance(row: AttemptRow, now: number) {
    if (row.position === maxPosition(row.id)) return close(row, now, "finished");
    const following = row.position + 1;
    db.prepare("UPDATE answers SET shown_at = ? WHERE attempt_id = ? AND position = ?").run(now, row.id, following);
    const deadline = row.mode === "drill" ? now + row.remaining_ms : row.deadline_at;
    db.prepare("UPDATE attempts SET position = ?, deadline_at = ? WHERE id = ?").run(following, deadline, row.id);
    return find(row.browser_id, row.id)!;
  }

  function move(browser: string, input: Move, now?: number) {
    return transaction(() => {
      const timestamp = now ?? Date.now();
      const stored = find(browser, input.id);
      if (!stored) return null;
      let row = expire(stored, timestamp);
      if (row.ended_at !== null || input.position !== row.position) return view(row, timestamp);
      if (input.intent === "finish") return view(close(row, timestamp, "abandoned"), timestamp);

      const current = db.prepare("SELECT * FROM answers WHERE attempt_id = ? AND position = ?").get(row.id, row.position) as AnswerRow;
      if (row.mode === "drill" && input.intent === "next" && current.outcome) return view(advance(row, timestamp), timestamp);
      if (current.outcome || input.intent === "next") return view(row, timestamp);
      if (input.intent === "hint") {
        if (row.mode === "drill") db.prepare("UPDATE answers SET hinted = 1 WHERE attempt_id = ? AND position = ?").run(row.id, row.position);
        return view(row, timestamp);
      }

      const question = JSON.parse(current.item) as Question;
      if (input.intent === "answer" && !question.options.some(({ id }) => id === input.selectedId)) throw new InputError("Wähle eine Antwort aus.");
      const selected = input.intent === "answer" ? input.selectedId! : null;
      const outcome = selected === null ? "skipped" : selected === question.correctId ? "correct" : "wrong";
      const elapsed = Math.max(0, timestamp - current.shown_at!);
      db.prepare("UPDATE answers SET outcome = ?, selected_id = ?, elapsed_ms = ? WHERE attempt_id = ? AND position = ?").run(outcome, selected, elapsed, row.id, row.position);
      if (row.mode === "mock") return view(advance(row, timestamp), timestamp);
      db.prepare("UPDATE attempts SET deadline_at = NULL, remaining_ms = ? WHERE id = ?").run(Math.max(0, row.deadline_at! - timestamp), row.id);
      row = find(row.browser_id, row.id)!;
      return view(row, timestamp);
    });
  }

  function history(browser: string, now = Date.now()) {
    return transaction(() => {
      const overdue = db.prepare("SELECT * FROM attempts WHERE browser_id = ? AND ended_at IS NULL AND deadline_at <= ?").all(browser, now) as AttemptRow[];
      for (const row of overdue) expire(row, now);
      const attempts = db.prepare("SELECT * FROM attempts WHERE browser_id = ? ORDER BY started_at DESC, rowid DESC").all(browser) as AttemptRow[];
      return attempts.map((row) => metadata(row, summaries(row.id)));
    });
  }

  return { start, get, move, history, health: () => db.prepare("SELECT 1 FROM sqlite_schema LIMIT 1").get(), close: () => db.close() };
}

let store: ReturnType<typeof openAttempts> | undefined;

export function attempts() {
  return store ??= openAttempts(process.env.CCAT_DB_PATH || resolve(".data/ccat.sqlite"));
}
