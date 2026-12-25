"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Play } from "lucide-react";
import { areas, families, familyKeys } from "@/lib/catalog";
import type { Area, Family } from "@/lib/catalog";
import { requestAttempt } from "./client-api";

export function DrillControls({ area, defaultFamily }: { area: Area; defaultFamily?: Family }) {
  const router = useRouter();
  const busy = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [count, setCount] = useState(10);
  const [seconds, setSeconds] = useState(180);
  const available = familyKeys().filter((kind) => families[kind].area === area);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setError("");
    const fields = new FormData(event.currentTarget);
    try {
      const result = await requestAttempt({
        intent: "start", mode: "drill", target: fields.get("target"), count,
        durationMs: seconds * 1000, difficulty: Number(fields.get("difficulty")),
      });
      router.push(`/versuch/${result.id}`);
    } catch (cause) {
      setError((cause as Error).message);
      busy.current = false;
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="drill-form">
      <fieldset disabled={pending}>
        <div className="field">
          <label htmlFor="drill-target">Aufgabentyp</label>
          <select id="drill-target" name="target" defaultValue={defaultFamily ?? area}>
            <option value={area}>Alle Typen · {areas[area]}</option>
            {available.map((kind) => <option key={kind} value={kind}>{families[kind].label}</option>)}
          </select>
        </div>
        <div className="field-row">
          <div className="field">
            <label htmlFor="drill-count">Aufgaben</label>
            <select id="drill-count" value={count} onChange={(event) => {
              const amount = Number(event.target.value);
              setCount(amount);
              setSeconds(amount * 18);
            }}>
              <option value={5}>5</option><option value={10}>10</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="drill-time">Zeit in Sekunden</label>
            <input id="drill-time" type="number" min={30} max={1800} required value={seconds} onChange={(event) => setSeconds(event.currentTarget.valueAsNumber || 0)} />
          </div>
          <div className="field">
            <label htmlFor="drill-difficulty">Schwierigkeit</label>
            <select id="drill-difficulty" name="difficulty" defaultValue="2">
              <option value="1">Leicht</option><option value="2">Standard</option><option value="3">Anspruchsvoll</option><option value="4">Extra hart</option>
            </select>
          </div>
        </div>
      </fieldset>
      {error && <p role="alert" className="error">{error}</p>}
      <button className="button primary" disabled={pending}><Play size={16} /> {pending ? "Wird vorbereitet…" : "Übung starten"}</button>
    </form>
  );
}

export function MockStart() {
  const router = useRouter();
  const busy = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function start(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setError("");
    try {
      const level = new FormData(event.currentTarget).get("difficulty");
      const result = await requestAttempt({
        intent: "start", mode: "mock", difficulty: level ? Number(level) : undefined,
      });
      router.push(`/versuch/${result.id}`);
    } catch (cause) {
      setError((cause as Error).message);
      busy.current = false;
      setPending(false);
    }
  }

  return (
    <form onSubmit={start} className="drill-form">
      <div className="field">
        <label htmlFor="mock-difficulty">Schwierigkeit</label>
        <select id="mock-difficulty" name="difficulty" defaultValue="" disabled={pending}>
          <option value="">Gemischt</option>
          <option value="1">Leicht</option>
          <option value="2">Mittel</option>
          <option value="3">Schwer</option>
          <option value="4">Extra hart</option>
        </select>
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      <button className="button primary" disabled={pending}>
        {pending ? "Wird vorbereitet…" : "Mock-Exam starten"} <ArrowRight size={17} />
      </button>
    </form>
  );
}
