import { Check, type LucideIcon, Monitor, Moon, Sun } from "lucide-react";
import { MODES, type Mode, PALETTES, type Palette, useTheme } from "@/lib/theme";

const MODE_LABELS: Record<Mode, { label: string; icon: LucideIcon }> = {
  light: { label: "Yorug'", icon: Sun },
  dark: { label: "Qorong'i", icon: Moon },
  system: { label: "Tizim", icon: Monitor },
};

// Swatches don't use the theme tokens: each button has to show its own palette.
const PALETTE_LABELS: Record<Palette, { label: string; swatch: string }> = {
  indigo: { label: "Indigo", swatch: "oklch(0.5 0.2 275)" },
  emerald: { label: "Zumrad", swatch: "oklch(0.5 0.13 160)" },
  rose: { label: "Atirgul", swatch: "oklch(0.55 0.2 12)" },
};

export function ModePicker() {
  const mode = useTheme((state) => state.mode);
  const setMode = useTheme((state) => state.setMode);

  return (
    <div
      role="radiogroup"
      aria-label="Rejim"
      className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1"
    >
      {MODES.map((value) => {
        const { label, icon: Icon } = MODE_LABELS[value];
        const selected = value === mode;
        return (
          // biome-ignore lint/a11y/useSemanticElements: a button with a role is simpler than restyling a radio input into a button
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => setMode(value)}
            className="flex h-11 items-center justify-center gap-2 rounded-lg text-sm font-medium text-muted-foreground outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring aria-checked:bg-background aria-checked:text-foreground aria-checked:shadow-sm"
          >
            <Icon className="size-4" />
            {label}
          </button>
        );
      })}
    </div>
  );
}

export function PalettePicker() {
  const palette = useTheme((state) => state.palette);
  const setPalette = useTheme((state) => state.setPalette);

  return (
    <div role="radiogroup" aria-label="Rang" className="grid grid-cols-3 gap-2">
      {PALETTES.map((value) => {
        const { label, swatch } = PALETTE_LABELS[value];
        const selected = value === palette;
        return (
          // biome-ignore lint/a11y/useSemanticElements: same reason as above
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => setPalette(value)}
            className="flex flex-col items-center gap-2 rounded-xl border bg-card p-3 text-sm font-medium outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring aria-checked:border-primary aria-checked:ring-1 aria-checked:ring-primary"
          >
            <span
              className="flex size-9 items-center justify-center rounded-full text-white"
              style={{ backgroundColor: swatch }}
            >
              {selected && <Check className="size-4.5" strokeWidth={3} />}
            </span>
            {label}
          </button>
        );
      })}
    </div>
  );
}
