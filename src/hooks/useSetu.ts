"use client";

import { useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { sendMessage, speak, stopSpeaking } from "@/lib/client";
import { routeVoiceCommand } from "@/lib/voiceCommands";
import { useSession } from "@/store/session";
import { useVoiceStore } from "@/store/voice";
import { useConversation, nextId } from "@/store/conversation";
import { useVoice } from "./useVoice";
import { t, isLangCode } from "@/lib/i18n";

/**
 * The hands-free loop (claude.md §8): wake → listen → transcribe → think →
 * speak → follow-up. Voice commands (navigate/repeat/stop/switch language) are
 * routed deterministically; everything else goes to the agent supervisor.
 */
export function useSetu() {
  const router = useRouter();
  const { lang, profile, userId, setLang } = useSession();
  const voiceState = useVoiceStore((s) => s.state);
  const setVoiceState = useVoiceStore((s) => s.setState);
  const setLastAnswer = useVoiceStore((s) => s.setLastAnswer);
  const continuous = useVoiceStore((s) => s.continuous);
  const { messages, add, lastResult, activeSessionId } = useConversation();

  const ask = useCallback(
    async (text: string) => {
      if (!text.trim()) return;
      add({ id: nextId(), role: "user", text });
      setVoiceState("thinking");
      try {
        const userMsgCount = messages.filter((m) => m.role === "user").length;
        const turnIndex = userMsgCount + 1;
        const result = await sendMessage({
          message: text,
          profile,
          userId,
          conversationId: activeSessionId || userId,
          turnIndex,
        });
        add({ id: nextId(), role: "assistant", text: result.answer, result });
        setLastAnswer(result.answer);
        setVoiceState("speaking");
        await speak(result.answer, result.language);
      } catch {
        const msg = t(lang, "voice.networkError");
        add({ id: nextId(), role: "assistant", text: msg });
        setVoiceState("error-network");
        return;
      } finally {
        if (useVoiceStore.getState().state === "speaking") setVoiceState("idle");
      }
      if (continuous) startListening();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [profile, userId, lang, continuous, activeSessionId, messages],
  );

  const handleFinal = useCallback(
    (transcript: string) => {
      setVoiceState("transcribing");
      useVoiceStore.getState().setTranscript(transcript);
      const cmd = routeVoiceCommand(transcript);
      
      if (typeof window !== "undefined" && window.location.pathname === "/schemes" && cmd.action === "ask") {
        useVoiceStore.getState().setSchemesQuery(cmd.text);
      }

      switch (cmd.action) {
        case "stop":
          stopSpeaking();
          setVoiceState("idle");
          return;
        case "repeat": {
          const a = lastResult()?.answer ?? useVoiceStore.getState().lastAnswer;
          if (a) {
            setVoiceState("speaking");
            void speak(a, lang).then(() => setVoiceState("idle"));
          } else {
            setVoiceState("idle");
          }
          return;
        }
        case "help":
          void ask(t(lang, "common.help"));
          return;
        case "switchLanguage":
          if (isLangCode(cmd.lang)) setLang(cmd.lang);
          setVoiceState("idle");
          return;
        case "navigate":
          router.push(cmd.target === "home" ? "/" : `/${cmd.target}`);
          setVoiceState("idle");
          return;
        case "fillForm":
          router.push("/profile");
          setVoiceState("idle");
          return;
        case "ask":
        default:
          void ask(cmd.text);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lang],
  );

  const { supported, listening, interim, start, stop } = useVoice({
    lang,
    onFinal: handleFinal,
    onSilence: () => setVoiceState("idle"),
    onError: (kind) => setVoiceState(kind === "mic" ? "error-mic" : "error-network"),
  });

  const startListening = useCallback(() => {
    stopSpeaking(); // barge-in: stop any current speech before listening
    useVoiceStore.getState().setTranscript("");
    setVoiceState("listening");
    start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stopListening = useCallback(() => {
    stop();
    setVoiceState("idle");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleMic = useCallback(() => {
    if (listening) stopListening();
    else startListening();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listening]);

  const setContinuous = useVoiceStore((s) => s.toggleContinuous);

  // Speak a line, then open the mic — the "agent talks first, then listens" flow.
  const greetAndListen = useCallback(
    (text: string) => {
      add({ id: nextId(), role: "assistant", text });
      setLastAnswer(text);
      setVoiceState("speaking");
      void speak(text, lang).then(() => startListening());
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lang],
  );

  return {
    ask,
    toggleMic,
    startListening,
    stopListening,
    greetAndListen,
    setContinuous,
    voiceState,
    listening,
    interim,
    micSupported: supported,
    messages,
  };
}
