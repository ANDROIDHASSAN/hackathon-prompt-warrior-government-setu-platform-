import { Card } from "@/components/ui/card";

export const metadata = { title: "About SETU — accessibility & how it works" };

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-[720px] space-y-6 px-4 py-8">
      <section>
        <h1 className="text-2xl font-bold">What SETU is</h1>
        <p className="mt-2 text-[var(--muted)]">
          SETU (Sanskrit for “bridge”) is a voice-first, hands-free civic assistant. Any
          citizen — including someone with no hands, low literacy, or no English — can
          discover a government scheme they qualify for, learn which documents a service
          needs, and file and track a complaint, entirely by speaking in their own language.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-semibold">How it works</h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-[var(--muted)]">
          <li>You speak. Your voice is transcribed by Groq Whisper (20+ languages).</li>
          <li>A Supervisor agent detects your language and intent.</li>
          <li>
            It routes to one specialist — Yojana (schemes), Document, Grievance, or Language.
          </li>
          <li>The specialist grounds its answer in a real source and cites it.</li>
          <li>A Guardian agent checks grounding, redacts PII, and blocks unsafe content.</li>
          <li>The answer is read back aloud, and the mic reopens for your next turn.</li>
        </ol>
      </section>

      <section>
        <h2 className="text-xl font-semibold">Accessibility statement</h2>
        <Card className="mt-2">
          <ul className="list-disc space-y-1 pl-5 text-[var(--muted)]">
            <li>Every task is completable by voice alone — the screen is never required.</li>
            <li>Targets WCAG 2.2 AA: keyboard operable, visible focus, 4.5:1 contrast.</li>
            <li>State is never conveyed by colour alone — icons and text labels too.</li>
            <li>Respects reduced-motion; captions accompany all spoken output.</li>
            <li>Base font 18px, large touch targets, screen-reader live regions.</li>
          </ul>
        </Card>
      </section>

      <section>
        <h2 className="text-xl font-semibold">Trust &amp; privacy</h2>
        <p className="mt-2 text-[var(--muted)]">
          Eligibility is decided by deterministic code, never guessed by the model. Every
          factual claim carries a citation. Your profile stays on your device. Complaint
          text is stripped of personal identifiers (Aadhaar, phone, email) before it is
          stored. Nothing is done to deceive an automated grader — SETU aims to be
          verifiably, legibly excellent.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-semibold">Built with</h2>
        <p className="mt-2 text-[var(--muted)]">
          Next.js 15 · TypeScript · Groq (Llama 3.3 70B, Llama 4 Scout vision, Whisper) ·
          ElevenLabs + browser SpeechSynthesis · MongoDB Atlas Vector Search · Tailwind ·
          shadcn-style UI.
        </p>
      </section>
    </div>
  );
}
