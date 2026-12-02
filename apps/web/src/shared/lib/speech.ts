/** Languages offered for reading cards aloud. The browser's voices decide which actually work. */
export const SPEECH_LANGUAGES = [
  "en-US",
  "en-GB",
  "ru-RU",
  "uz-UZ",
  "tr-TR",
  "kk-KZ",
  "de-DE",
  "fr-FR",
  "es-ES",
  "it-IT",
  "pt-BR",
  "ar-SA",
  "fa-IR",
  "hi-IN",
  "zh-CN",
  "ja-JP",
  "ko-KR",
  "uk-UA",
  "pl-PL",
] as const;

export function canSpeak(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

function voiceFor(lang: string): SpeechSynthesisVoice | undefined {
  const voices = speechSynthesis.getVoices();
  const wanted = lang.toLowerCase();
  const base = wanted.split("-")[0];
  return (
    voices.find((voice) => voice.lang.toLowerCase() === wanted) ??
    voices.find((voice) => voice.lang.toLowerCase().split("-")[0] === base)
  );
}

/** Reads text aloud with the system's speech synthesis, replacing anything already playing. */
export function speak(text: string, lang: string): void {
  if (!canSpeak() || !text.trim()) return;
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;
  const voice = voiceFor(lang);
  if (voice) utterance.voice = voice;
  utterance.rate = 0.95;
  speechSynthesis.speak(utterance);
}

export function stopSpeaking(): void {
  if (canSpeak()) speechSynthesis.cancel();
}

/** The language's name in the interface language, e.g. "English (United States)". */
export function languageName(code: string, locale: string): string {
  try {
    return new Intl.DisplayNames([locale], { type: "language" }).of(code) ?? code;
  } catch {
    return code;
  }
}
