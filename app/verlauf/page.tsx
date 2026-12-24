import Link from "next/link";
import { ArrowRight, ChartNoAxesCombined } from "lucide-react";
import { attempts } from "@/lib/attempts";
import { currentBrowser } from "@/lib/browser";
import type { AttemptSummary } from "@/lib/catalog";
import { Shell } from "../shell";
import { clock, dates, endLabels, titleFor } from "../format";

const filters = [
  { id: "", text: "Alle" }, { id: "drill", text: "Übungen" }, { id: "mock", text: "Mock-Exams" },
];

function trendKey(item: AttemptSummary) {
  return `${item.version}/${item.language}/${item.durationMs}`;
}

export default async function HistoryPage({ searchParams }: { searchParams: Promise<{ modus?: string }> }) {
  const browser = await currentBrowser();
  const mode = (await searchParams).modus;
  const filter = mode === "drill" || mode === "mock" ? mode : "";
  const history = (browser ? attempts().history(browser) : []);
  const visible = filter ? history.filter((item) => item.mode === filter) : history;
  const mocks = history.filter((item) => item.mode === "mock" && item.endedAt !== null && item.reason !== "abandoned");
  const groups = new Map<string, AttemptSummary[]>();
  for (const mock of mocks) {
    const key = trendKey(mock);
    groups.set(key, [...(groups.get(key) ?? []), mock]);
  }

  return (
    <Shell active="/verlauf">
      <div className="page-heading"><h1>Verlauf</h1><p>Deine Ergebnisse, Antwortzeiten und Fehler im Überblick.</p></div>
      {filter !== "drill" && groups.size > 0 && <section className="panel trend">
        <h2>Mock-Exam-Verlauf</h2>
        {[...groups.values()].map((group) => (
          <div className="trend-group" key={trendKey(group[0])}>
            <p>Testplan {group[0].version} · {group[0].language.toUpperCase()} · {clock(group[0].durationMs)} · letzte {Math.min(8, group.length)} Durchläufe</p>
            <ol>
              {group.slice(0, 8).reverse().map((item) => <li key={item.id}>
                <Link href={`/versuch/${item.id}`} aria-label={`${dates.format(item.startedAt)}, ${item.summary.correct} von ${item.summary.total} richtig`}>
                  <span>{dates.format(item.startedAt)}</span>
                  <span className="trend-track" aria-hidden><span style={{ width: `${100 * item.summary.correct / item.summary.total}%` }} /></span>
                  <strong>{item.summary.correct} / {item.summary.total}</strong>
                </Link>
              </li>)}
            </ol>
          </div>
        ))}
      </section>}
      <section className="panel history-panel">
        <div className="section-title">
          <h2>Versuche</h2>
          <nav aria-label="Versuche filtern" className="filter-nav">{filters.map(({ id, text }) => <Link key={id} href={id ? `/verlauf?modus=${id}` : "/verlauf"} aria-current={filter === id ? "page" : undefined}>{text}</Link>)}</nav>
        </div>
        {visible.length === 0 ? <div className="empty"><ChartNoAxesCombined size={25} /><p>Hier sind noch keine Versuche gespeichert.</p><Link className="button secondary" href={filter === "mock" ? "/mock" : "/"}>{filter === "mock" ? "Zum Mock-Exam" : "Zur ersten Übung"} <ArrowRight size={16} /></Link></div> :
          <ul className="attempt-list">{visible.map((item) => (
            <li key={item.id}><Link href={`/versuch/${item.id}`}>
              <span><strong>{titleFor(item)}</strong><small>{dates.format(item.startedAt)} · {item.reason ? endLabels[item.reason] : "Läuft"}</small></span>
              <span>{item.endedAt ? `${item.summary.correct} / ${item.summary.total} richtig` : "Fortsetzen"} <ArrowRight size={17} /></span>
            </Link></li>
          ))}</ul>}
      </section>
    </Shell>
  );
}
