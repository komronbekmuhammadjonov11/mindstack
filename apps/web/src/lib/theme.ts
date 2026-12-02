import { create } from "zustand";

export const MODES = ["light", "dark", "system"] as const;
export type Mode = (typeof MODES)[number];

export const PALETTES = ["indigo", "emerald", "rose"] as const;
export type Palette = (typeof PALETTES)[number];

// These keys must match the inline script in index.html.
const MODE_KEY = "fc-mode";
const PALETTE_KEY = "fc-theme";
const COLOR_KEY = "fc-theme-color";

const systemDark = window.matchMedia("(prefers-color-scheme: dark)");

function read<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const value = localStorage.getItem(key);
    return allowed.includes(value as T) ? (value as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // localStorage can be unavailable in private mode: the choice still applies for this session.
  }
}

function isDark(mode: Mode): boolean {
  return mode === "dark" || (mode === "system" && systemDark.matches);
}

/** Keeps the browser chrome and PWA status bar the same color as the page background. */
function syncThemeColor() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const context = canvas.getContext("2d");
  if (!context) return;
  // meta theme-color does not understand oklch(), so convert the color to hex through a canvas.
  context.fillStyle = getComputedStyle(document.body).backgroundColor;
  context.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = context.getImageData(0, 0, 1, 1).data;
  const hex = `#${[r, g, b].map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", hex);
  write(COLOR_KEY, hex);
}

function apply(mode: Mode, palette: Palette) {
  const root = document.documentElement;
  root.classList.toggle("dark", isDark(mode));
  root.dataset.theme = palette;
  syncThemeColor();
}

function applyWithTransition(mode: Mode, palette: Palette) {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!document.startViewTransition || reduceMotion) {
    apply(mode, palette);
    return;
  }
  document.startViewTransition(() => apply(mode, palette));
}

interface ThemeState {
  mode: Mode;
  palette: Palette;
  /** The effective mode, resolved even when `mode` is "system". */
  resolvedMode: "light" | "dark";
  setMode: (mode: Mode) => void;
  setPalette: (palette: Palette) => void;
}

export const useTheme = create<ThemeState>((set, get) => {
  const mode = read(MODE_KEY, MODES, "system");
  const palette = read(PALETTE_KEY, PALETTES, "indigo");

  return {
    mode,
    palette,
    resolvedMode: isDark(mode) ? "dark" : "light",
    setMode(next) {
      write(MODE_KEY, next);
      set({ mode: next, resolvedMode: isDark(next) ? "dark" : "light" });
      applyWithTransition(next, get().palette);
    },
    setPalette(next) {
      write(PALETTE_KEY, next);
      set({ palette: next });
      applyWithTransition(get().mode, next);
    },
  };
});

/** Called once at app startup. */
export function initTheme() {
  const { mode, palette } = useTheme.getState();
  apply(mode, palette);

  // Follow the device when its color scheme changes and the user chose "system".
  systemDark.addEventListener("change", () => {
    const current = useTheme.getState();
    if (current.mode !== "system") return;
    useTheme.setState({ resolvedMode: systemDark.matches ? "dark" : "light" });
    apply(current.mode, current.palette);
  });
}
