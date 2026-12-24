import Link from "next/link";
import { ArrowRight, ClipboardList, Clock3, ListChecks, MoveRight } from "lucide-react";
import { currentBrowser } from "@/lib/browser";
import { attempts } from "@/lib/attempts";
import { Shell } from "../shell";
import { MockStart } from "../start-controls";

export default async function MockPage() {
  const browser = await currentBrowser();
  const ongoing = (browser ? attempts().history(browser) : []).find((item) => item.mode === "mock" && item.endedAt === null);
  return (
    <Shell active="/mock">
      <div className="page-heading"><h1>Mock-Exam</h1><p>Trainiere den Zeitdruck des CCAT mit eigenen Übungsaufgaben.</p></div>
      {ongoing && <Link href={`/versuch/${ongoing.id}`} className="resume"><Clock3 size={18} /> Laufendes Mock-Exam fortsetzen <ArrowRight size={16} /></Link>}
      <section className="panel mock-panel">
        <span className="area-icon"><ClipboardList size={23} /></span>
        <h2>Bereit für 15 Minuten?</h2>
        <ul className="exam-rules">
          <li><ListChecks size={20} /><span><strong>50 Aufgaben aus drei Bereichen</strong><small>Sprachverständnis, Mathematik &amp; Logik und räumliches Denken.</small></span></li>
          <li><Clock3 size={20} /><span><strong>Ein gemeinsamer Timer</strong><small>Die Zeit startet sofort und läuft auch beim Neuladen weiter.</small></span></li>
          <li><MoveRight size={20} /><span><strong>Antworten oder überspringen</strong><small>Dieser Mock geht nur vorwärts. Lösungen erscheinen nach dem Abschluss.</small></span></li>
        </ul>
        <p>Jede richtige Antwort zählt einen Punkt. Falsche Antworten kosten keine Punkte. Übe ohne Taschenrechner.</p>
        <MockStart />
      </section>
      <section className="panel mock-panel format-panel">
        <h2>Format auf einen Blick</h2>
        <p>Criteria bestätigt 50 Fragen in 15 Minuten, die drei Aufgabenbereiche und die Wertung ohne Punktabzug. Die fünf Antwortoptionen orientieren sich an den öffentlichen Beispielfragen.</p>
        <p>Der Trainer verwendet 17 Sprachaufgaben, 17 Aufgaben zu Mathematik und Logik und 16 räumliche Aufgaben. Aufgaben, Schwierigkeitsstufen und Vorwärtsnavigation sind Teil dieser Simulation. Für deinen Online-Termin gelten die Hinweise in deiner Einladung und auf dem Startbildschirm.</p>
        <a className="button secondary" href="https://www.criteriacorp.com/candidates/practice-tests">Offizielle Mini-Übung bei Criteria <ArrowRight size={16} /></a>
      </section>
    </Shell>
  );
}
