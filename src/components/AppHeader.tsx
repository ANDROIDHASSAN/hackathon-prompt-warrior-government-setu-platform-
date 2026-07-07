"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "@/store/session";
import { LANGUAGES, t, isLangCode } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", key: "nav.home" },
  { href: "/chat", key: "nav.chat" },
  { href: "/schemes", key: "nav.schemes" },
  { href: "/complaints", key: "nav.complaints" },
  { href: "/profile", key: "nav.profile" },
  { href: "/about", key: "nav.about" },
] as const;

export function AppHeader() {
  const pathname = usePathname();
  const { lang, setLang } = useSession();

  return (
    <header className="sticky top-0 z-40 bg-[var(--surface)] shadow-sm">
      <div className="tricolor" />
      <div className="mx-auto flex max-w-[1040px] items-center gap-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-2.5">
          <span
            className="flex h-10 w-10 items-center justify-center rounded-full text-white"
            style={{ background: "linear-gradient(135deg,#f59e0b,#ea580c)" }}
            aria-hidden
          >
            <span className="text-lg font-bold">से</span>
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-xl font-bold text-[var(--ashoka)]">SETU</span>
            <span className="text-[11px] font-medium text-[var(--muted)]">
              Smart Bharat Assistant
            </span>
          </span>
        </Link>

        <nav aria-label="Main" className="ml-auto hidden gap-0.5 md:flex">
          {NAV.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-md px-3 py-2 text-[15px] font-semibold",
                  active
                    ? "bg-[var(--ashoka-soft)] text-[var(--ashoka)]"
                    : "text-[var(--muted)] hover:bg-black/5",
                )}
              >
                {t(lang, item.key)}
              </Link>
            );
          })}
        </nav>

        <label className="ml-auto flex items-center gap-2 md:ml-2">
          <span className="sr-only">Choose language</span>
          <select
            value={lang}
            onChange={(e) => {
              if (isLangCode(e.target.value)) setLang(e.target.value);
            }}
            className="min-h-[44px] rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-base font-medium"
            aria-label="Choose language"
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.native}
              </option>
            ))}
          </select>
        </label>
      </div>

      <nav
        aria-label="Main mobile"
        className="flex overflow-x-auto border-t border-[var(--border)] px-2 py-1 md:hidden"
      >
        {NAV.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "whitespace-nowrap rounded-md px-3 py-2 text-sm font-semibold",
                active ? "text-[var(--ashoka)]" : "text-[var(--muted)]",
              )}
            >
              {t(lang, item.key)}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
