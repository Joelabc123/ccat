import { attempts } from "@/lib/attempts";

export const dynamic = "force-dynamic";

export function GET() {
  try {
    if (attempts().health()) return Response.json({ status: "ok" });
  } catch (error) {
    console.error("CCAT health check failed", error);
  }
  return Response.json({ status: "unavailable" }, { status: 503 });
}
