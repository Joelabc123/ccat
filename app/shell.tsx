import Link from "next/link";
import { BookOpen, BrainCircuit, ChartNoAxesCombined, ClipboardList, PanelsTopLeft } from "lucide-react";
import { PwaInstall } from "./pwa-install";

const navigation = [
  { href: "/", name: "Üben", Icon: PanelsTopLeft },
  { href: "/mock", name: "Mock-Exam", Icon: ClipboardList },
  { href: "/wortschatz", name: "Wortschatz", Icon: BookOpen },
  { href: "/verlauf", name: "Verlauf", Icon: ChartNoAxesCombined },
];

export function Shell({ active, children }: { active: string; children: React.ReactNode }) {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link href="/" className="brand">
          <span className="brand-icon"><BrainCircuit size={22} /></span>
          <span>CCAT Trainer</span>
        </Link>
        <nav aria-label="Hauptnavigation">
          {navigation.map(({ href, name, Icon }) => (
            <Link key={href} href={href} aria-current={active === href ? "page" : undefined} className={active === href ? "nav-link active" : "nav-link"}>
              <Icon size={18} /> {name}
            </Link>
          ))}
        </nav>
        <PwaInstall />
      </aside>
      <main className="workspace">{children}</main>
    </div>
  );
}
