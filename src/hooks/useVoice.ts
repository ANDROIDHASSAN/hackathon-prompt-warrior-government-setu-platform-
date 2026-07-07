"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Speech-to-text via MediaRecorder → Groq Whisper (`/api/voice/transcribe`).
 *
 * We deliberately do NOT use the browser Web Speech API: privacy browsers
 * (Brave, hardened Chromium) block it and it fails with a "network" error. This
 * records mic audio locally, auto-stops on silence, and transcribes on the
 * server — working in every browser and matching claude.md §7.2 (Groq Whisper
 * primary). Fully hands-free with silence detection.
 */
export interface UseVoiceOptions {
  lang: string;
  onFinal: (transcript: string) => void;
  onSilence?: () => void;
  onError?: (kind: "mic" | "network") => void;
}

const SILENCE_MS = 1300; // stop this long after speech ends
const MAX_MS = 13000; // hard cap on a single utterance
const NO_SPEECH_MS = 6000; // give up if nothing is said
const SPEECH_THRESHOLD = 0.012; // normalized RMS considered "speech"

export function useVoice({ lang, onFinal, onSilence, onError }: UseVoiceOptions) {
  const [supported, setSupported] = useState(true);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");

  const mediaRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const langRef = useRef(lang);
  langRef.current = lang;

  useEffect(() => {
    const ok =
      typeof window !== "undefined" &&
      typeof navigator !== "undefined" &&
      !!navigator.mediaDevices?.getUserMedia &&
      typeof window.MediaRecorder !== "undefined";
    setSupported(ok);
  }, []);

  const cleanup = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    audioCtxRef.current?.close().catch(() => {});
    audioCtxRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  const stop = useCallback(() => {
    if (mediaRef.current && mediaRef.current.state !== "inactive") {
      mediaRef.current.stop();
    }
    setListening(false);
  }, []);

  const start = useCallback(async () => {
    if (mediaRef.current && mediaRef.current.state === "recording") return;
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      onError?.("mic");
      return;
    }
    streamRef.current = stream;
    chunksRef.current = [];

    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(stream);
    } catch {
      onError?.("mic");
      cleanup();
      return;
    }
    mediaRef.current = recorder;

    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };

    recorder.onstop = async () => {
      cleanup();
      setInterim("");
      const blob = new Blob(chunksRef.current, {
        type: recorder.mimeType || "audio/webm",
      });
      if (blob.size < 1200) {
        // effectively silence — don't burn a transcription call
        setListening(false);
        onSilence?.();
        return;
      }
      try {
        const form = new FormData();
        form.append("audio", blob, "speech.webm");
        const res = await fetch("/api/voice/transcribe", { method: "POST", body: form });
        if (!res.ok) throw new Error(`transcribe_${res.status}`);
        const data = (await res.json()) as { text: string };
        const text = (data.text ?? "").trim();
        setListening(false);
        if (text) {
          onFinal(text);
        } else {
          onSilence?.();
        }
      } catch {
        setListening(false);
        onError?.("network");
      }
    };

    recorder.start();
    setListening(true);
    setInterim("");

    // --- Silence / voice-activity detection ---
    const AudioCtor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    const startedAt = performance.now();
    let lastVoiceAt = startedAt;
    let sawSpeech = false;

    if (AudioCtor) {
      const ctx = new AudioCtor();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);
      const buf = new Uint8Array(analyser.fftSize);

      const tick = () => {
        analyser.getByteTimeDomainData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) {
          const v = (buf[i]! - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / buf.length);
        const now = performance.now();
        if (rms > SPEECH_THRESHOLD) {
          sawSpeech = true;
          lastVoiceAt = now;
          setInterim("…");
        }
        const elapsed = now - startedAt;
        const silentFor = now - lastVoiceAt;
        const shouldStop =
          elapsed > MAX_MS ||
          (sawSpeech && silentFor > SILENCE_MS) ||
          (!sawSpeech && elapsed > NO_SPEECH_MS);
        if (shouldStop) {
          stop();
          return;
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } else {
      // No AnalyserNode — fall back to a fixed 5s window.
      window.setTimeout(() => stop(), 5000);
    }
  }, [onFinal, onError, stop, cleanup]);

  useEffect(
    () => () => {
      try {
        mediaRef.current?.stop();
      } catch {
        /* noop */
      }
      cleanup();
    },
    [cleanup],
  );

  return { supported, listening, interim, start, stop };
}
