import type { Choice, Figure, GridFigure as Grid, PublicQuestion, Question } from "@/lib/catalog";
import { vocabularyTranslation } from "@/lib/word-translations";

import { SpatialFigure } from "./spatial-figure";

function GridFigure({ figure }: { figure: Grid }) {
  const size = figure.size ?? 3;
  const marked = new Set(figure.cells);
  const label = `Marked cells: ${figure.cells.map((cell) => `row ${Math.floor(cell / size) + 1}, column ${cell % size + 1}`).join("; ")}`;
  return <span className="figure" style={{ "--size": size } as React.CSSProperties} role="img" aria-label={label}>{Array.from({ length: size * size }, (_, i) => <span aria-hidden key={i} className={marked.has(i) ? "marked" : ""} />)}</span>;
}

function AnswerFigure({ figure }: { figure: Figure }) {
  if ("kind" in figure) return <SpatialFigure figure={figure} />;
  if ("cells" in figure) return <GridFigure figure={figure} />;
  return (
    <span className="figure nested-figure" role="img" aria-label={`Outer shape: ${figure.outer}.${figure.middle ? ` Middle shape: ${figure.middle}.` : ""} Inner shape: ${figure.inner}.`}>
      <span className={`silhouette outline ${figure.outer}`} aria-hidden />
      {figure.middle && <span className={`silhouette outline middle ${figure.middle}`} aria-hidden />}
      <span className={`silhouette center ${figure.middle ? "small" : ""} ${figure.inner}`} aria-hidden />
    </span>
  );
}

export function ChoiceContent({ choice }: { choice: Pick<Choice, "figure" | "text"> }) {
  return choice.figure ? <AnswerFigure figure={choice.figure} /> : <span>{choice.text}</span>;
}

export function QuestionBody({ question }: { question: Pick<Question | PublicQuestion, "prompt" | "stimulus"> }) {
  const stimulus = question.stimulus;
  const firstFigure = stimulus?.kind === "figures" ? stimulus.figures.find((figure) => figure !== null) : undefined;
  const drawn = firstFigure && "kind" in firstFigure;
  const paired = drawn && firstFigure.kind === "blocks";
  const standaloneGrid = drawn && (firstFigure.kind === "areaGrid" || firstFigure.kind === "numberGrid") ? firstFigure : null;
  return (
    <div lang="en" className="question-content">
      <h2>{question.prompt}</h2>
      {standaloneGrid && <AnswerFigure figure={standaloneGrid} />}
      {stimulus?.kind === "figures" && !standaloneGrid && (
        <div className={paired ? "figure-set block-pairs" : drawn ? "figure-set drawn-set" : "figure-set"} style={{ "--columns": stimulus.columns } as React.CSSProperties}>
          {stimulus.figures.map((item, index) => item
            ? <AnswerFigure key={index} figure={item} />
            : <span key={index} className="figure figure-missing" aria-label="Missing figure">?</span>)}
        </div>
      )}
      {stimulus?.kind === "table" && (
        <div className="table-scroll">
          <table className="stimulus-table">
            <thead><tr>{stimulus.headers.map((header) => <th key={header} scope="col">{header}</th>)}</tr></thead>
            <tbody>{stimulus.rows.map(([label, ...values]) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                {values.map((value, i) => <td key={i}>{value}</td>)}
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      {stimulus?.kind === "bars" && (
        <div className="question-bars" aria-label={stimulus.headers[1]}>
          {stimulus.rows.map(([label, amount]) => (
            <div className="data-bar-row" key={label}>
              <span>{label}</span>
              <span className="data-bar-track" aria-hidden><span style={{ width: `${100 * amount / Math.max(...stimulus.rows.map((row) => row[1]))}%` }} /></span>
              <b>{amount}</b>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AnswerExplanation({ question, selectedId }: { question: Question; selectedId: string | null }) {
  const correct = question.options.find((item) => item.id === question.correctId);
  const selected = question.options.find((item) => item.id === selectedId);
  const translation = selected && selected.id !== question.correctId ? vocabularyTranslation(question) : undefined;
  return (
    <div className="explanation">
      {selected && selected.id !== correct?.id && <div><strong>Deine Antwort</strong><span lang="en"><ChoiceContent choice={selected} /></span></div>}
      {correct && <div><strong>Richtige Antwort</strong><span lang="en"><ChoiceContent choice={correct} /></span></div>}
      {selected?.misconception && selected.id !== correct?.id && <p>{selected.misconception}</p>}
      <p>{question.explanation}</p>
      {translation && <div><strong>Auf Deutsch</strong><span><span lang="en">{translation.word}</span> – {translation.german}</span></div>}
    </div>
  );
}
