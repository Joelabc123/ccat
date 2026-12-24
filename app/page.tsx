import Link from "next/link";
import { ArrowRight, BookOpen, Calculator, Clock3, Shapes } from "lucide-react";
import { attempts } from "@/lib/attempts";
import { areas, families, isArea, isFamily } from "@/lib/catalog";
import type { Area } from "@/lib/catalog";
import { currentBrowser } from "@/lib/browser";
import { Shell } from "./shell";
import { DrillControls } from "./start-controls";

const cards = [
  { id: "verbal", Icon: BookOpen, description: "Wortbeziehungen, Satzlogik und Aufmerksamkeit." },
  { id: "math", Icon: Calculator, description: "Kopfrechnen, Zahlenmuster und Schlussfolgerungen." },
  { id: "spatial", Icon: Shapes, description: "Figuren drehen, vergleichen und ergänzen." },
] as const;

export default async function PracticePage({ searchParams }: { searchParams: Promise<{ bereich?: string; typ?: string }> }) {
  const browser = await currentBrowser();
  const query = await searchParams;
  const family = query.typ && isFamily(query.typ) ? query.typ : undefined;
  const area: Area = family ? families[family].area : query.bereich && isArea(query.bereich) ? query.bereich : "verbal";
  const recent = (browser ? attempts().history(browser) : []).find((item) => item.endedAt === null);

  return (
    <Shell active="/">
      <div className="page-heading"><h1>Üben</h1><p>Trainiere gezielt einzelne Aufgabentypen unter Zeitdruck.</p></div>
      {recent && <Link href={`/versuch/${recent.id}`} className="resume"><Clock3 size={18} /> {recent.mode === "mock" ? "Laufendes Mock-Exam" : "Laufende Übung"} fortsetzen <ArrowRight size={16} /></Link>}
      <div className="area-grid" aria-label="Übungsbereiche">
        {cards.map(({ id, Icon, description }) => (
          <Link className={id === area ? "area-card selected" : "area-card"} key={id} href={`/?bereich=${id}`} aria-current={id === area ? "true" : undefined}>
            <span className="area-icon"><Icon size={23} /></span>
            <strong>{areas[id]}</strong>
            <span>{description}</span>
          </Link>
        ))}
      </div>
      <div className="practice-grid">
        <section className="panel training">
          <h2>Übung einstellen</h2>
          <DrillControls key={family ?? area} area={area} defaultFamily={family} />
        </section>
        <section className="panel exam-preview">
          <span className="area-icon"><Clock3 size={23} /></span>
          <h2>Ein ganzer Durchlauf</h2>
          <p>50 gemischte Aufgaben in 15 Minuten. Die Lösungen siehst du nach dem Ende.</p>
          <Link href="/mock" className="button secondary">Zum Mock-Exam <ArrowRight size={16} /></Link>
        </section>
      </div>
    </Shell>
  );
}
