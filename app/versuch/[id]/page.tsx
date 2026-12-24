import { notFound } from "next/navigation";
import { currentBrowser } from "@/lib/browser";
import { attempts } from "@/lib/attempts";
import { Shell } from "../../shell";
import { Runner } from "./runner";

export default async function AttemptPage({ params }: { params: Promise<{ id: string }> }) {
  const browser = await currentBrowser();
  const attempt = browser ? attempts().get(browser, (await params).id) : null;
  if (!attempt) notFound();
  return <Shell active={attempt.phase === "review" ? "/verlauf" : attempt.mode === "mock" ? "/mock" : "/"}><Runner key={attempt.id} initial={attempt} /></Shell>;
}
