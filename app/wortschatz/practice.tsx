"use client";

import { useEffect, useRef, useState } from "react";
import { BookOpen, Check, RotateCcw } from "lucide-react";
import { readProgress, recordReview, reviewBatch } from "@/lib/vocabulary-review";
import type { Progress } from "@/lib/vocabulary-review";

const storageKey = "ccat-vocabulary-progress-v1";

type Session = {
  cards: ReturnType<typeof reviewBatch>;
  position: number;
  revealed: boolean;
};

export function VocabularyPractice() {
  const [session, setSession] = useState<Session | null>(null);
  const [progress, setProgress] = useState<Progress>({});
  const [storageFailed, setStorageFailed] = useState(false);
  const card = session?.cards[session.position];
  const heading = useRef<HTMLHeadingElement>(null);
  const meaning = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (session) (session.revealed ? meaning : heading).current?.focus();
  }, [session]);

  function loadProgress() {
    try {
      return { ...progress, ...readProgress(localStorage.getItem(storageKey)) };
    } catch {
      setStorageFailed(true);
      return progress;
    }
  }

  function startRound() {
    const saved = loadProgress();
    setProgress(saved);
    setSession({ cards: reviewBatch(saved, Date.now()), position: 0, revealed: false });
  }

  function grade(remembered: boolean) {
    if (!session?.revealed || !card) return;
    const saved = loadProgress();
    const updated = { ...saved, [card.id]: recordReview(saved[card.id], remembered, Date.now()) };
    setProgress(updated);
    try {
      localStorage.setItem(storageKey, JSON.stringify(updated));
      setStorageFailed(false);
    } catch {
      setStorageFailed(true);
    }
    setSession({ ...session, position: session.position + 1, revealed: false });
  }

  return (
    <section className="panel vocabulary-panel" aria-label="Wortschatzkarten">
      <span className="area-icon"><BookOpen size={23} /></span>
      <div className="vocabulary-card">
        {session && card ? (
          <>
            <p className="vocabulary-meta">Karte {session.position + 1} von {session.cards.length}</p>
            <h2 ref={heading} tabIndex={-1} lang="en">{card.word}</h2>
            <p lang="en">{card.example}</p>
            {session.revealed && <p ref={meaning} tabIndex={-1} className="vocabulary-meaning"><strong>Auf Deutsch</strong>{card.meaning}</p>}
          </>
        ) : !session ? (
          <>
            <h2>Englisch im Kontext</h2>
            <p>Überlege dir die Bedeutung und decke sie dann auf. Wörter, die du noch nicht wusstest, kommen in der nächsten Runde zuerst.</p>
          </>
        ) : session.cards.length > 0 ? (
          <>
            <h2 ref={heading} tabIndex={-1}>Runde abgeschlossen</h2>
            <p>Gewusste Wörter werden mit wachsenden Abständen wieder fällig.</p>
          </>
        ) : (
          <>
            <h2 ref={heading} tabIndex={-1}>Alles für jetzt wiederholt</h2>
            <p>Schau später wieder vorbei, wenn weitere Karten fällig sind.</p>
          </>
        )}
      </div>
      {storageFailed && <p role="status">Der Browser konnte den Lernstand nicht dauerhaft speichern.</p>}
      {session && card ? (
        session.revealed ? (
          <div className="button-row">
            <button type="button" className="button secondary" onClick={() => grade(false)}><RotateCcw size={16} /> Nochmal üben</button>
            <button type="button" className="button primary" onClick={() => grade(true)}><Check size={16} /> Gewusst</button>
          </div>
        ) : (
          <button type="button" className="button primary" onClick={() => setSession({ ...session, revealed: true })}>Bedeutung anzeigen</button>
        )
      ) : (
        <button type="button" className="button primary" onClick={startRound}>
          {!session ? "Lernrunde starten" : session.cards.length > 0 ? "Nächste Runde" : "Fällige Karten prüfen"}
        </button>
      )}
    </section>
  );
}
