import { vocabulary } from "./vocabulary.ts";

const reviewDays = [1, 3, 7, 14, 30];
const dayMs = 24 * 60 * 60 * 1000;

type Review = { streak: number; dueAt: number };
export type Progress = Record<string, Review>;

export function readProgress(value: string | null): Progress {
  if (!value) return {};
  try {
    const data: unknown = JSON.parse(value);
    if (!data || typeof data !== "object" || Array.isArray(data)) return {};
    return Object.fromEntries(Object.entries(data).filter(([, entry]) =>
      Number.isInteger(entry?.streak) && entry.streak >= 0 &&
      entry.streak <= reviewDays.length && Number.isFinite(entry.dueAt) && entry.dueAt >= 0));
  } catch {
    return {};
  }
}

export function reviewBatch(progress: Progress, now: number) {
  const due = vocabulary.filter(({ id }) => progress[id]?.dueAt <= now)
    .sort((a, b) => progress[a.id].dueAt - progress[b.id].dueAt);
  const unseen = vocabulary.filter(({ id }) => !progress[id]);
  return [...due, ...unseen].slice(0, 10);
}

export function recordReview(previous: Review | undefined, remembered: boolean, now: number): Review {
  if (!remembered) return { streak: 0, dueAt: now };
  const index = Math.min(previous?.streak ?? 0, reviewDays.length - 1);
  return { streak: index + 1, dueAt: now + reviewDays[index] * dayMs };
}
