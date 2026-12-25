import { NextResponse } from "next/server";
import { isDifficulty } from "@/lib/catalog";
import { attempts, InputError } from "@/lib/attempts";
import { currentBrowser, rememberBrowser } from "@/lib/browser";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const failure = (message: string, status: number) => NextResponse.json({ error: message }, { status });

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id");
  const browser = await currentBrowser();
  const attempt = id && browser ? attempts().get(browser, id) : null;
  return attempt ? NextResponse.json(attempt) : failure("Versuch nicht gefunden.", 404);
}

export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) return failure("Ungültiges Anfrageformat.", 415);

  let body: Record<string, unknown> | null;
  try {
    body = await request.json();
  } catch {
    return failure("Ungültige Anfrage.", 400);
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) return failure("Ungültige Anfrage.", 400);

  try {
    if (body.intent === "start") {
      const { target, count, durationMs, difficulty, excludeAttempt, excludePosition } = body;
      const validDifficulty = isDifficulty(difficulty);
      if (body.mode === "mock" && (difficulty === undefined || validDifficulty)) {
        return NextResponse.json(attempts().start(await rememberBrowser(), { mode: "mock", difficulty }));
      }
      if (body.mode === "drill" && typeof target === "string" && typeof count === "number" && typeof durationMs === "number" && validDifficulty) {
        return NextResponse.json(attempts().start(await rememberBrowser(), {
          mode: "drill", target, count, durationMs, difficulty,
          excludeAttempt: typeof excludeAttempt === "string" ? excludeAttempt : undefined,
          excludePosition: typeof excludePosition === "number" ? excludePosition : undefined,
        }));
      }
    }
    const { intent, id, position, selectedId } = body;
    if ((intent === "answer" || intent === "skip" || intent === "next" || intent === "hint" || intent === "finish") &&
        typeof id === "string" && typeof position === "number" && Number.isInteger(position)) {
      const browser = await currentBrowser();
      const result = browser ? attempts().move(browser, { id, position, intent, selectedId: typeof selectedId === "string" ? selectedId : undefined }) : null;
      return result ? NextResponse.json(result) : failure("Versuch nicht gefunden.", 404);
    }
    return failure("Ungültige Aktion.", 400);
  } catch (error) {
    if (error instanceof InputError) return failure(error.message, 400);
    console.error("CCAT request failed", error);
    return failure("Der Versuch konnte nicht gespeichert werden. Versuche es erneut oder lade die Seite neu.", 500);
  }
}
