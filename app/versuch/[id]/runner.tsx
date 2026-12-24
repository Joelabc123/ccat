"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, CircleHelp, Clock3 } from "lucide-react";
import { families } from "@/lib/catalog";
import type { AttemptView } from "@/lib/catalog";
import { requestAttempt } from "../../client-api";
import { clock, outcomeLabels, titleFor } from "../../format";
import { AnswerExplanation, ChoiceContent, QuestionBody } from "../../question";
import { Review } from "./review";

type Intent = "answer" | "skip" | "hint" | "next" | "finish";

export function Runner({ initial }: { initial: AttemptView }) {
  const [attempt, setAttempt] = useState(initial);
  const [positionChoice, setPositionChoice] = useState<{ position: number; id: string } | null>(null);
  const [time, setTime] = useState(initial.phase === "review" ? 0 : initial.remainingMs);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const busy = useRef(false);
  const timedOut = useRef(false);
  const anchor = useRef(0);

  const update = useCallback(async (body: object | string, showPending = true) => {
    if (busy.current) return;
    busy.current = true;
    if (showPending) setPending(true);
    setError("");
    try {
      const result = await requestAttempt(body);
      anchor.current = performance.now();
      setAttempt(result);
      if (result.phase !== "review") {
        setTime(result.remainingMs);
        timedOut.current = false;
      }
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      busy.current = false;
      if (showPending) setPending(false);
    }
  }, []);

  useEffect(() => {
    if (attempt.phase === "review") return;
    if (!anchor.current) anchor.current = performance.now();
    const refresh = () => {
      if (document.visibilityState === "visible") void update(attempt.id, false);
    };
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("pageshow", refresh);
    const interval = attempt.phase === "question" ? window.setInterval(() => {
      const remaining = Math.max(0, attempt.remainingMs - (performance.now() - anchor.current));
      setTime(remaining);
      if (remaining === 0 && !timedOut.current && !busy.current) {
        timedOut.current = true;
        void update(attempt.id, false);
      }
    }, 200) : undefined;
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, [attempt, update]);

  useEffect(() => {
    if (initial.phase === "review") return;
    const refresh = window.setTimeout(() => void update(initial.id, false), 0);
    return () => window.clearTimeout(refresh);
  }, [initial.id, initial.phase, update]);

  if (attempt.phase === "review") return <Review attempt={attempt} />;
  const selected = positionChoice?.position === attempt.position ? positionChoice.id : null;
  const act = (intent: Intent) => update({ id: attempt.id, position: attempt.position, intent, selectedId: selected });
  const title = attempt.mode === "mock" ? "Mock-Exam" : titleFor(attempt);
  const hasTime = time > 0;
  const isQuestion = attempt.phase === "question";
  const progress = (attempt.position + (isQuestion ? 0 : 1)) / attempt.summary.total;

  return (
    <div className="runner">
      <header className="runner-head">
        <div><h1>{title}</h1><p>Aufgabe {attempt.position + 1} von {attempt.summary.total}</p></div>
        <div className={time <= 30_000 && isQuestion ? "timer urgent" : "timer"} aria-label="Restzeit">
          <Clock3 size={19} /><span>{clock(time)}</span>
        </div>
      </header>
      <progress className="progress" value={progress} max={1} aria-label="Fortschritt im Versuch" />
      {attempt.repeated > 0 && <p className="notice">In diesem Durchlauf stammen {attempt.repeated} Aufgaben aus zuletzt gesehenen Varianten.</p>}
      <section className="panel question-panel">
        {attempt.mode === "drill" && <p className="question-type">{families[attempt.question.family].label}</p>}
        <QuestionBody question={attempt.question} />
        {isQuestion ? (
          <form onSubmit={(event) => {
            event.preventDefault();
            if (selected !== null && hasTime) void act("answer");
          }}>
            <fieldset className={attempt.question.options.some((option) => option.figure) ? "choices visual-choices" : "choices"} disabled={pending || !hasTime} lang="en">
              <legend className="sr-only">Answer choices</legend>
              {attempt.question.options.map((option, index) => (
                <label key={option.id} className={option.id === selected ? "choice chosen" : "choice"}>
                  <input type="radio" name={`choice-${attempt.position}`} checked={selected === option.id} onChange={() => setPositionChoice({ position: attempt.position, id: option.id })} />
                  <span className="letter">{String.fromCharCode(65 + index)}</span>
                  <ChoiceContent choice={option} />
                </label>
              ))}
            </fieldset>
            {attempt.hint && <p className="hint" role="status"><CircleHelp size={18} /> {attempt.hint}</p>}
            <div className="button-row runner-actions">
              {attempt.mode === "drill" && !attempt.hint && <button className="button quiet" type="button" onClick={() => void act("hint")} disabled={pending || !hasTime}><CircleHelp size={17} /> Hinweis</button>}
              <button className="button quiet" type="button" onClick={() => void act("skip")} disabled={pending || !hasTime}>Überspringen</button>
              <button className="button primary" disabled={selected === null || pending || !hasTime}>Antwort abgeben <ArrowRight size={17} /></button>
            </div>
          </form>
        ) : attempt.feedback && (
          <>
            <span className={`status ${attempt.feedback.outcome}`}>{outcomeLabels[attempt.feedback.outcome]}</span>
            <AnswerExplanation question={attempt.feedback.question} selectedId={attempt.feedback.selectedId} />
            <button type="button" className="button primary" onClick={() => void act("next")} disabled={pending}>{attempt.position + 1 === attempt.summary.total ? "Ergebnis ansehen" : "Nächste Aufgabe"} <ArrowRight size={17} /></button>
          </>
        )}
        {error && <div className="error" role="alert">{error} <button type="button" className="text-button" onClick={() => void update(attempt.id)}>Stand neu laden</button></div>}
      </section>
      <button type="button" className="text-button end-attempt" disabled={pending} onClick={() => {
        if (window.confirm("Möchtest du den Versuch beenden? Der bisherige Stand wird gespeichert.")) void act("finish");
      }}>Versuch beenden</button>
    </div>
  );
}
