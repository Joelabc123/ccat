import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "./globals.css";
import { PwaProvider } from "./pwa-install";

export const metadata: Metadata = {
  title: "CCAT Trainer",
  description: "Dein persönlicher Trainingsbereich für den Criteria Cognitive Aptitude Test.",
  robots: { index: false, follow: false },
  icons: { icon: "/pwa/icon-192.png", apple: "/pwa/icon-180.png" },
  appleWebApp: { capable: true, title: "CCAT Trainer" },
};

export const viewport: Viewport = { themeColor: "#112b23", viewportFit: "cover" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="de"><body><PwaProvider>{children}</PwaProvider></body></html>;
}
