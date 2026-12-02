import type { Deck } from "@flashcard/shared";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { type DeckOptions, updateDeckOptions } from "@/entities/deck";
import { canSpeak, languageName, SPEECH_LANGUAGES } from "@/shared/lib/speech";
import { Label } from "@/shared/ui/label";
import { NativeSelect } from "@/shared/ui/native-select";
import { ResponsiveDialog } from "@/shared/ui/responsive-dialog";
import { Switch } from "@/shared/ui/switch";

interface DeckOptionsDialogProps {
  deck: Deck;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** How this deck is studied: card languages for reading aloud, and typing the answer. Saves as you change it. */
export function DeckOptionsDialog({ deck, open, onOpenChange }: DeckOptionsDialogProps) {
  const { t, i18n } = useTranslation();
  const id = useId();
  const save = (changes: Partial<DeckOptions>) => void updateDeckOptions(deck.id, changes);
  const speech = canSpeak();

  const languageSelect = (field: "frontLang" | "backLang", label: string) => (
    <div className="grid gap-2">
      <Label htmlFor={`${id}-${field}`}>{label}</Label>
      <NativeSelect
        id={`${id}-${field}`}
        value={deck[field] ?? ""}
        onChange={(event) => save({ [field]: event.target.value || null })}
      >
        <option value="">{t("deckOptions.noLanguage")}</option>
        {SPEECH_LANGUAGES.map((code) => (
          <option key={code} value={code}>
            {languageName(code, i18n.language)}
          </option>
        ))}
      </NativeSelect>
    </div>
  );

  const switchRow = (
    field: "autoSpeak" | "typeAnswer",
    title: string,
    hint: string,
    disabled = false,
  ) => (
    <div className="flex items-center justify-between gap-4 rounded-2xl border bg-card px-4 py-3.5">
      <Label htmlFor={`${id}-${field}`} className="grid gap-0.5">
        <span>{title}</span>
        <span className="text-sm font-normal text-muted-foreground">{hint}</span>
      </Label>
      <Switch
        id={`${id}-${field}`}
        checked={deck[field]}
        disabled={disabled}
        onCheckedChange={(checked) => save({ [field]: checked })}
      />
    </div>
  );

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t("deckOptions.title")}
      description={deck.name}
    >
      <div className="grid gap-4">
        {languageSelect("frontLang", t("deckOptions.frontLang"))}
        {languageSelect("backLang", t("deckOptions.backLang"))}
        {switchRow(
          "autoSpeak",
          t("deckOptions.autoSpeak"),
          t(speech ? "deckOptions.autoSpeakHint" : "deckOptions.noSpeech"),
          !speech || (!deck.frontLang && !deck.backLang),
        )}
        {switchRow("typeAnswer", t("deckOptions.typeAnswer"), t("deckOptions.typeAnswerHint"))}
      </div>
    </ResponsiveDialog>
  );
}
