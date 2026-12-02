import type { ReactNode } from "react";
import { buttonVariants } from "@/shared/ui/button";

interface TopBarProps {
  /** Usually a back link or a badge. */
  start?: ReactNode;
  title?: ReactNode;
  /** Icon buttons for the page's main actions. */
  end?: ReactNode;
}

/** The sticky bar at the top of every screen, centred like a phone app on any width. */
export function TopBar({ start, title, end }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-border/60 bg-background/85 pt-[env(safe-area-inset-top)] backdrop-blur-lg">
      <div className="mx-auto grid h-14 max-w-2xl grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 px-2">
        <div className="flex items-center justify-start gap-1">{start}</div>
        <div className="max-w-[60vw] min-w-0 truncate text-center text-base font-semibold sm:max-w-md">
          {title}
        </div>
        <div className="flex items-center justify-end gap-1">{end}</div>
      </div>
    </header>
  );
}

/** Class names for an icon button placed in the top bar. */
export const topBarIconClass = buttonVariants({
  variant: "ghost",
  size: "icon",
  className: "size-10 [&_svg]:size-5",
});
