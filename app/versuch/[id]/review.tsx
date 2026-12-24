"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ChevronDown, RotateCcw } from "lucide-react";
import { areas, families, familyKeys } from "@/lib/catalog";
import type { AnswerReview, AttemptView, Family } from "@/lib/catalog";
import { requestAttempt } from "../../client-api";
import { endLabels, elapsed, outcomeLabels, titleFor } from "../../format";
import { AnswerExplanation, QuestionBody } from "../../question";

function stats(items: AnswerReview[]) {
  const correct = items.filter((item) => item.outcome === "correct").length;
  const wrong = items.filter((item) => item.outcome === "wrong").length;
  const times = items.filter((item) => item.selectedId !== null).map((item) => item.elapsedMs!).sort((a, b) => a - b);
  const center = Math.floor(times.length / 2);
  return {
    correct, wrong, skipped: items.filter((item) => item.outcome === "skipped").length,
    open: items.filter((item) => item.outcome === "unanswered" || item.outcome === "unseen").length,
    medianMs: times.length ? (times[center] + times[Math.floor((times.length - 1) / 2)]) / 2 : null,
  };
}

export function Review({ attempt }: { attempt: Extract<AttemptView, { phase: "review" }> }) {
  const router = useRouter();
  const [filter, setFilter] = useState("errors");
  const [error, setError] = useState("");
  const [repeat, setRepeat] = useState<number | null>(null);
  const { summary, answers } = attempt;
  const visible = filter === "all" ? answers : answers.filter((answer) => filter === "errors" ? answer.outcome === "wrong" || answer.outcome === "skipped" : answer.outcome === "unseen" || answer.outcome === "unanswered");
  const familiesInRun = familyKeys().filter((kind) => answers.some((answer) => answer.question.family === kind));

  async function retry(item: AnswerReview) {
    if (repeat !== null) return;
    setError("");
    setRepeat(item.position);
    try {
      const next = await requestAttempt({
        intent: "start", mode: "drill", target: item.question.family, count: 5, durationMs: 90_000,
        difficulty: item.question.difficulty, excludeAttempt: attempt.id, excludePosition: item.position,
      });
      router.push(`/versuch/${next.id}`);
    } catch (cause) {
      setError((cause as Error).message);
      setRepeat(null);
    }
  }

  return (
    <>
      <Link href="/verlauf" className="back"><ArrowLeft size={17} /> Zum Verlauf</Link>
      <div className="page-heading"><h1>{titleFor(attempt)} · Ergebnis</h1><p>{endLabels[attempt.reason ?? "finished"]}</p></div>
      <div className="metrics">
        <div className="panel metric accent"><span>Richtige Antworten</span><strong>{summary.correct}<small> / {summary.total}</small></strong></div>
        <div className="panel metric"><span>Beantwortet</span><strong>{summary.answered}<small> / {summary.total}</small></strong></div>
        <div className="panel metric"><span>Trefferquote</span><strong>{summary.answered ? `${Math.round(summary.correct / summary.answered * 100)} %` : "–"}</strong></div>
        <div className="panel metric"><span>Median je Antwort</span><strong>{elapsed(summary.medianMs)}</strong></div>
      </div>
      <section className="panel report-panel">
        <h2>Nach Aufgabentyp</h2>
        <p>{summary.wrong} falsch · {summary.skipped} übersprungen · {summary.unanswered} offen · {summary.unseen} nicht erreicht{attempt.mode === "drill" ? ` · ${summary.hinted} mit Hinweis` : ""}</p>
        <div className="table-scroll">
          <table className="result-table">
            <thead><tr><th>Aufgabentyp</th><th>Richtig</th><th>Falsch</th><th>Übersprungen</th><th>Offen / nicht erreicht</th><th>Median</th></tr></thead>
            <tbody>{(Object.keys(areas) as (keyof typeof areas)[]).flatMap((area) => {
              const types = familiesInRun.filter((kind) => families[kind].area === area);
              if (!types.length) return [];
              return [
                <tr className="area-row" key={area}><th colSpan={6}>{areas[area]}</th></tr>,
                ...types.map((kind: Family) => {
                  const subset = answers.filter((answer) => answer.question.family === kind);
                  const value = stats(subset);
                  return <tr key={kind}><th scope="row">{families[kind].label}</th><td>{value.correct} / {subset.length}</td><td>{value.wrong}</td><td>{value.skipped}</td><td>{value.open}</td><td>{elapsed(value.medianMs)}</td></tr>;
                }),
              ];
            })}</tbody>
          </table>
        </div>
      </section>
      <section className="panel report-panel">
        <div className="section-title"><h2>Aufgaben nacharbeiten</h2>
          <label className="sr-only" htmlFor="review-filter">Aufgaben filtern</label>
          <select id="review-filter" value={filter} onChange={(event) => setFilter(event.target.value)}><option value="errors">Falsch und übersprungen</option><option value="open">Offen und nicht erreicht</option><option value="all">Alle Aufgaben</option></select>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        {visible.length === 0 && <p>Für diesen Filter gibt es keine Aufgaben.</p>}
        <div className="review-list">
          {visible.map((answer) => (
            <details key={answer.position} className="review-item">
              <summary><span>Aufgabe {answer.position + 1} <strong>{families[answer.question.family].label}</strong></span><span className={`status ${answer.outcome}`}>{outcomeLabels[answer.outcome]}</span><ChevronDown size={17} /></summary>
              <div className="review-detail">
                <QuestionBody question={answer.question} />
                <p className="question-type">{answer.elapsedMs === null ? "Keine Bearbeitungszeit" : `Bearbeitungszeit ${elapsed(answer.elapsedMs)}`}{answer.hinted ? " · Hinweis genutzt" : ""}</p>
                <AnswerExplanation question={answer.question} selectedId={answer.selectedId} />
                <button type="button" disabled={repeat !== null} onClick={() => void retry(answer)} className="button secondary"><RotateCcw size={16} /> {repeat === answer.position ? "Wird vorbereitet…" : "Diesen Typ erneut üben"}</button>
              </div>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
