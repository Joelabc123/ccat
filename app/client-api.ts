import type { AttemptView } from "@/lib/catalog";

export async function requestAttempt(body: object | string): Promise<AttemptView> {
  const response = typeof body === "string"
    ? await fetch(`/api/attempts?id=${encodeURIComponent(body)}`, { cache: "no-store" })
    : await fetch("/api/attempts", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
  if (!response.ok) {
    const { error } = await response.json().catch(() => ({}));
    throw new Error(error || "Der Versuch konnte nicht geladen werden.");
  }
  return response.json();
}
