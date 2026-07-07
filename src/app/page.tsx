"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { Search, FileText, Megaphone, ClipboardList, ArrowRight } from "lucide-react";
import { VoiceOrb } from "@/components/VoiceOrb";
import { Button } from "@/components/ui/button";
import { useSetu } from "@/hooks/useSetu";
import { useSession } from "@/store/session";
import { t } from "@/lib/i18n";
import { VOICE_STATE_LABEL } from "@/store/voice";

const EXAMPLES = [
  { key: "home.example.scheme", emoji: "🏠" },
  { key: "home.example.document", emoji: "📄" },
  { key: "home.example.complaint", emoji: "💧" },
  { key: "home.example.status", emoji: "🔎" },
] as const;

const CARDS = [
  { href: "/schemes", icon: Search, title: "card.schemes.title", desc: "card.schemes.desc" },
  { href: "/chat", icon: FileText, title: "card.documents.title", desc: "card.documents.desc" },
  { href: "/chat", icon: Megaphone, title: "card.complaints.title", desc: "card.complaints.desc" },
  { href: "/complaints", icon: ClipboardList, title: "card.track.title", desc: "card.track.desc" },
] as const;

export default function HomePage() {
  const router = useRouter();
  const { lang, setLang } = useSession();
  const { ask, greetAndListen, toggleMic, voiceState, interim, listening } = useSetu();

  function go(text: string) {
    router.push("/chat");
    void ask(text);
  }

  return (
    <div className="mx-auto max-w-[1040px] px-4 py-8">
      {/* Voice-first hero */}
      <section className="card overflow-hidden">
        <div
          className="flex flex-col items-center px-4 py-10 text-center"
          style={{
            background: "linear-gradient(180deg, #fff7ed 0%, #ffffff 70%)",
          }}
        >
          <p className="text-sm font-semibold uppercase tracking-wide text-[var(--saffron-strong)]">
            {t(lang, "home.welcome")}
          </p>
          <h1 className="mt-2 max-w-[22ch] text-3xl font-bold text-[var(--ink)] sm:text-4xl">
            {t(lang, "app.tagline")}
          </h1>

          <div className="my-8 flex flex-col items-center gap-4">
            <VoiceOrb
              state={voiceState}
              label={listening ? interim || VOICE_STATE_LABEL.listening : undefined}
              onClick={toggleMic}
            />
            <div className="flex flex-col items-center gap-1.5">
              <span className="text-xs font-bold text-[var(--saffron-strong)] uppercase tracking-wider">Choose Language / भाषा</span>
              <div className="flex gap-1 bg-amber-50/40 p-1 rounded-full border border-amber-100/50 shadow-sm">
                {[
                  { code: "en", label: "English" },
                  { code: "hi", label: "हिन्दी" },
                  { code: "mr", label: "मराठी" }
                ].map((l) => (
                  <button
                    key={l.code}
                    type="button"
                    onClick={() => {
                      setLang(l.code as any);
                    }}
                    className={`px-4 py-1 rounded-full text-xs font-bold transition-all ${
                      lang === l.code
                        ? "bg-gradient-to-r from-[var(--saffron)] to-orange-500 text-white shadow-sm"
                        : "text-slate-600 hover:text-slate-950 hover:bg-black/5"
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <Button
            size="lg"
            onClick={() => greetAndListen(t(lang, "home.greeting"))}
            data-testid="voice-start"
            className="min-w-[240px]"
          >
            {t(lang, "home.start")}
          </Button>

          <form
            className="mt-6 flex w-full max-w-[520px] gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const input = e.currentTarget.elements.namedItem("q") as HTMLInputElement;
              if (input.value.trim()) go(input.value.trim());
            }}
          >
            <label className="flex-1">
              <span className="sr-only">{t(lang, "chat.placeholder")}</span>
              <input
                name="q"
                type="text"
                placeholder={t(lang, "chat.placeholder")}
                className="min-h-[48px] w-full rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] px-4 text-lg"
                data-testid="home-input"
              />
            </label>
            <Button type="submit" size="lg" data-testid="home-send">
              {t(lang, "chat.send")}
            </Button>
          </form>

          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {EXAMPLES.map((ex) => (
              <button
                key={ex.key}
                onClick={() => go(t(lang, ex.key))}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm font-medium hover:border-[var(--saffron)]"
              >
                <span aria-hidden>{ex.emoji}</span>
                {t(lang, ex.key)}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Dashboard cards */}
      <h2 className="mb-3 mt-8 text-xl font-bold">{t(lang, "home.dashboard")}</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {CARDS.map((c) => {
          const Icon = c.icon;
          return (
            <Link
              key={c.title}
              href={c.href}
              className="card group flex items-start gap-4 p-5 transition-colors hover:border-[var(--saffron)]"
            >
              <span
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--radius)] text-white"
                style={{ background: "linear-gradient(135deg,#f59e0b,#ea580c)" }}
                aria-hidden
              >
                <Icon className="h-6 w-6" />
              </span>
              <span className="flex-1">
                <span className="flex items-center gap-1 text-lg font-semibold text-[var(--ink)]">
                  {t(lang, c.title)}
                  <ArrowRight className="h-4 w-4 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
                </span>
                <span className="mt-0.5 block text-[var(--muted)]">{t(lang, c.desc)}</span>
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
