import { cn } from "@/shared/lib/utils";

/** Hues that read well as tile backgrounds in both light and dark mode. */
const HUES = [275, 160, 12, 220, 45, 320, 195];

function hueFor(name: string): number {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + (char.codePointAt(0) ?? 0)) >>> 0;
  return HUES[hash % HUES.length] ?? HUES[0] ?? 275;
}

/** A coloured tile with the deck's first letter. The colour is stable for a given name. */
export function DeckAvatar({ name, className }: { name: string; className?: string }) {
  const hue = hueFor(name);
  const letter = [...name.trim()][0]?.toUpperCase() ?? "?";
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-11 shrink-0 items-center justify-center rounded-xl text-lg font-bold text-white",
        className,
      )}
      style={{
        background: `linear-gradient(135deg, oklch(0.68 0.16 ${hue}), oklch(0.55 0.18 ${hue + 20}))`,
      }}
    >
      {letter}
    </span>
  );
}
