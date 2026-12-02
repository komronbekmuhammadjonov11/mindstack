import { CardField } from "@flashcard/shared";

export interface CardSides {
  /** What the card asks. */
  prompt: string;
  /** What the user should recall. */
  answer: string;
  description: string;
  imageId: string | null;
}

/** The content of one card. Template index 1 is the reverse card, which asks back → front. */
export function cardSides(
  fields: Readonly<Record<string, string>>,
  templateIndex: number,
): CardSides {
  const front = fields[CardField.Front] ?? "";
  const back = fields[CardField.Back] ?? "";
  const reversed = templateIndex === 1;
  return {
    prompt: reversed ? back : front,
    answer: reversed ? front : back,
    description: fields[CardField.Description] ?? "",
    imageId: fields[CardField.Image] || null,
  };
}
