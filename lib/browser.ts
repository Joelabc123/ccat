import "server-only";
import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";

const name = "ccat_browser";
const pattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

export async function currentBrowser() {
  const value = (await cookies()).get(name)?.value;
  return value && pattern.test(value) ? value : null;
}

export async function rememberBrowser() {
  const id = await currentBrowser() ?? randomUUID();
  (await cookies()).set(name, id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 400 * 24 * 60 * 60,
  });
  return id;
}
