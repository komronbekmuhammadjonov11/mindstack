import type { Locale } from "@flashcard/shared";

interface SampleContent {
  deckName: string;
  /** Country → capital. */
  pairs: [string, string][];
}

export const SAMPLE_CONTENT: Record<Locale, SampleContent> = {
  uz: {
    deckName: "Dunyo poytaxtlari",
    pairs: [
      ["Fransiya", "Parij"],
      ["Yaponiya", "Tokio"],
      ["Germaniya", "Berlin"],
      ["Italiya", "Rim"],
      ["Ispaniya", "Madrid"],
      ["Turkiya", "Anqara"],
      ["Misr", "Qohira"],
      ["Kanada", "Ottava"],
      ["Avstraliya", "Kanberra"],
      ["Janubiy Koreya", "Seul"],
      ["Qozog'iston", "Astana"],
    ],
  },
  ru: {
    deckName: "Столицы мира",
    pairs: [
      ["Франция", "Париж"],
      ["Япония", "Токио"],
      ["Германия", "Берлин"],
      ["Италия", "Рим"],
      ["Испания", "Мадрид"],
      ["Турция", "Анкара"],
      ["Египет", "Каир"],
      ["Канада", "Оттава"],
      ["Австралия", "Канберра"],
      ["Южная Корея", "Сеул"],
      ["Казахстан", "Астана"],
    ],
  },
  en: {
    deckName: "World capitals",
    pairs: [
      ["France", "Paris"],
      ["Japan", "Tokyo"],
      ["Germany", "Berlin"],
      ["Italy", "Rome"],
      ["Spain", "Madrid"],
      ["Türkiye", "Ankara"],
      ["Egypt", "Cairo"],
      ["Canada", "Ottawa"],
      ["Australia", "Canberra"],
      ["South Korea", "Seoul"],
      ["Kazakhstan", "Astana"],
    ],
  },
};
