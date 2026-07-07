"use client";

import { MessageList } from "@/components/MessageList";
import { AgentActivity } from "@/components/AgentActivity";
import { VoiceBar } from "@/components/VoiceBar";
import { VoiceOrb } from "@/components/VoiceOrb";
import { useSetu } from "@/hooks/useSetu";
import { useSession } from "@/store/session";
import { useConversation } from "@/store/conversation";
import { t } from "@/lib/i18n";

export default function ChatPage() {
  const { lang } = useSession();
  const { ask, toggleMic, voiceState, listening, interim, micSupported, messages } =
    useSetu();
  const lastResult = useConversation((s) => s.lastResult)();

  return (
    <div className="mx-auto grid max-w-[900px] gap-6 px-4 py-6 lg:grid-cols-[1fr_320px]">
      <section className="flex min-h-[60vh] flex-col">
        {messages.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
            <VoiceOrb state={voiceState} onClick={toggleMic} />
            <p className="text-lg text-[var(--muted)]">{t(lang, "home.ask")}</p>
          </div>
        ) : (
          <div className="flex-1">
            <MessageList messages={messages} />
          </div>
        )}
        <div className="sticky bottom-0 mt-4 bg-[var(--bg)] pt-2">
          <VoiceBar
            onAsk={ask}
            onToggleMic={toggleMic}
            listening={listening}
            interim={interim}
            micSupported={micSupported}
          />
        </div>
      </section>

      <div className="lg:sticky lg:top-24 lg:self-start">
        <AgentActivity result={lastResult} />
      </div>
    </div>
  );
}
