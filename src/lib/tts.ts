import { useEffect, useState } from 'react';
import { AUDIO_MANIFEST } from '../data/audioManifest';

type SpeechListener = (speakingId: string | null, error: string | null) => void;

const HAS_PREGENERATED_AUDIO = Object.keys(AUDIO_MANIFEST).length > 0;

let currentSpeakingId: string | null = null;
let currentError: string | null = null;
let currentAudio: HTMLAudioElement | null = null;
let cachedVoice: SpeechSynthesisVoice | null = null;
const listeners = new Set<SpeechListener>();

function notifyListeners() {
  for (const listener of listeners) {
    listener(currentSpeakingId, currentError);
  }
}

export function isTTSSupported(): boolean {
  if (typeof window === 'undefined') return false;
  return HAS_PREGENERATED_AUDIO || 'speechSynthesis' in window;
}

function getAudioUrl(text: string): string | null {
  const entry = AUDIO_MANIFEST[text];
  if (!entry) return null;
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}${entry}`;
}

function selectArabicVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const normalized = (lang: string) => lang.toLowerCase().replace('_', '-');

  const preferredOrder = ['ar-sa', 'ar-ae', 'ar-jo', 'ar-eg', 'ar'];
  for (const code of preferredOrder) {
    const exact = voices.find((v) => normalized(v.lang) === code);
    if (exact) return exact;
    const prefix = voices.find((v) => normalized(v.lang).startsWith(code));
    if (prefix) return prefix;
  }

  return voices.find((v) => /arabic|arab/i.test(v.name)) ?? null;
}

export function stopSpeaking(): void {
  if (currentAudio) {
    try {
      currentAudio.pause();
      currentAudio.currentTime = 0;
      currentAudio.onended = null;
      currentAudio.onerror = null;
    } catch {
      // ignore
    }
    currentAudio = null;
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }

  currentSpeakingId = null;
  currentError = null;
  notifyListeners();
}

export interface SpeakOptions {
  id: string;
  rate?: number;
  onEnd?: () => void;
}

function speakWithWebSpeechFallback(text: string, options: SpeakOptions): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    currentSpeakingId = null;
    currentError = 'Audio kon niet worden afgespeeld in deze browser.';
    notifyListeners();
    return;
  }

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'ar-SA';
  utterance.rate = options.rate ?? 0.92;
  utterance.pitch = 1.0;

  if (!cachedVoice) {
    cachedVoice = selectArabicVoice();
  }
  if (cachedVoice) {
    utterance.voice = cachedVoice;
    utterance.lang = cachedVoice.lang;
  }

  utterance.onend = () => {
    if (currentSpeakingId === options.id) {
      currentSpeakingId = null;
      notifyListeners();
    }
    options.onEnd?.();
  };

  utterance.onerror = (event) => {
    if (event.error !== 'canceled' && event.error !== 'interrupted') {
      currentError = 'Audio kon niet worden afgespeeld.';
    }
    if (currentSpeakingId === options.id) {
      currentSpeakingId = null;
    }
    notifyListeners();
  };

  try {
    window.speechSynthesis.speak(utterance);
  } catch {
    currentSpeakingId = null;
    currentError = 'Audio kon niet worden afgespeeld.';
    notifyListeners();
  }
}

export function speakArabic(text: string, options: SpeakOptions): void {
  const trimmed = text.trim();
  if (!trimmed) return;

  // Toggle off if the same button is clicked while playing
  if (currentSpeakingId === options.id) {
    stopSpeaking();
    return;
  }

  stopSpeaking();

  currentError = null;
  currentSpeakingId = options.id;
  notifyListeners();

  const audioUrl = getAudioUrl(trimmed);

  if (audioUrl && typeof Audio !== 'undefined') {
    const audio = new Audio(audioUrl);
    audio.preload = 'auto';
    // Keep pitch natural when playing slower (e.g. 0.68x / 0.72x)
    const rate = Math.max(0.6, Math.min(1.25, options.rate ?? 0.95));
    audio.playbackRate = rate;
    if ('preservesPitch' in audio) {
      audio.preservesPitch = true;
    }
    currentAudio = audio;

    audio.onended = () => {
      if (currentAudio === audio) {
        currentAudio = null;
      }
      if (currentSpeakingId === options.id) {
        currentSpeakingId = null;
        notifyListeners();
      }
      options.onEnd?.();
    };

    audio.onerror = () => {
      if (currentAudio === audio) {
        currentAudio = null;
      }
      // Graceful fallback to Web Speech API if MP3 fails to load
      speakWithWebSpeechFallback(trimmed, options);
    };

    audio.play().catch((err: unknown) => {
      if (currentAudio !== audio) return;
      currentAudio = null;
      // If autoplay was blocked by the browser policy, fail silently without error banner
      const name = err instanceof Error ? err.name : '';
      if (name === 'NotAllowedError') {
        if (currentSpeakingId === options.id) {
          currentSpeakingId = null;
          notifyListeners();
        }
        return;
      }
      speakWithWebSpeechFallback(trimmed, options);
    });
    return;
  }

  speakWithWebSpeechFallback(trimmed, options);
}

export function useTTSState() {
  const [state, setState] = useState<{ speakingId: string | null; error: string | null }>({
    speakingId: currentSpeakingId,
    error: currentError,
  });
  const [voiceReady, setVoiceReady] = useState<boolean>(
    () => HAS_PREGENERATED_AUDIO || Boolean(selectArabicVoice())
  );

  useEffect(() => {
    const listener: SpeechListener = (speakingId, error) => {
      setState({ speakingId, error });
    };
    listeners.add(listener);

    if (!HAS_PREGENERATED_AUDIO && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const handleVoicesChanged = () => {
        cachedVoice = selectArabicVoice();
        setVoiceReady(Boolean(cachedVoice));
      };
      handleVoicesChanged();
      window.speechSynthesis.addEventListener?.('voiceschanged', handleVoicesChanged);
      return () => {
        listeners.delete(listener);
        window.speechSynthesis.removeEventListener?.('voiceschanged', handleVoicesChanged);
      };
    }

    return () => {
      listeners.delete(listener);
    };
  }, []);

  return {
    speakingId: state.speakingId,
    error: state.error,
    voiceReady,
    supported: isTTSSupported(),
  };
}
