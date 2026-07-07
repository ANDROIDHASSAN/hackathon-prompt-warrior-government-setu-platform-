import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { AppHeader } from "@/components/AppHeader";
import { GlobalVoiceDock } from "@/components/GlobalVoiceDock";

export const metadata: Metadata = {
  title: "SETU — Speak. Sarkar answers.",
  description:
    "A voice-first, hands-free civic assistant for India. Discover schemes, get document help, and file complaints by speaking in your own language.",
  applicationName: "SETU",
};

export const viewport: Viewport = {
  themeColor: "#1B4D8F",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        {/* Mukta: first-class Devanagari + Latin. Falls back to system-ui if the
            network blocks it — never a build/runtime hard dependency. */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Mukta:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-[var(--ashoka)] focus:px-4 focus:py-2 focus:text-white"
        >
          Skip to content
        </a>
        <Providers>
          <AppHeader />
          <main id="main">{children}</main>
          <GlobalVoiceDock />
        </Providers>
      </body>
    </html>
  );
}
