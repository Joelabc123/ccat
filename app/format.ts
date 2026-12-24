import { areas, families, isArea, isFamily } from "@/lib/catalog";
import type { AttemptSummary, Outcome } from "@/lib/catalog";

export const dates = new Intl.DateTimeFormat("de-DE", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Berlin",
});

export function clock(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function elapsed(ms: number | null) {
  return ms === null ? "–" : `${new Intl.NumberFormat("de-DE", { maximumFractionDigits: 1 }).format(ms / 1000)} s`;
}

export function titleFor(attempt: AttemptSummary) {
  if (attempt.mode === "mock") return "Mock-Exam";
  if (isFamily(attempt.target)) return families[attempt.target].label;
  if (isArea(attempt.target)) return areas[attempt.target];
  return "Übung";
}

export const outcomeLabels: Record<Outcome, string> = {
  correct: "Richtig", wrong: "Falsch", skipped: "Übersprungen", unseen: "Nicht erreicht", unanswered: "Offen gelassen",
};

export const endLabels = { finished: "Abgeschlossen", timeout: "Zeit abgelaufen", abandoned: "Vorzeitig beendet" };
