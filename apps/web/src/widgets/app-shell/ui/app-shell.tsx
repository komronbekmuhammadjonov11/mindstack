import type { ReactNode } from "react";
import { cn } from "@/shared/lib/utils";
import { TabBar } from "./navigation";

/**
 * The frame every screen sits in. It looks like a phone app at any width: one centred column
 * and a tab bar at the bottom. Focused flows (adding cards, importing) hide the tab bar.
 */
export function AppShell({ children, tabs = true }: { children: ReactNode; tabs?: boolean }) {
  return (
    <div className="min-h-dvh bg-background">
      {/* Bottom padding keeps content from hiding under the tab bar. */}
      <div className={cn(tabs && "pb-[calc(4.5rem+env(safe-area-inset-bottom))]")}>{children}</div>
      {tabs && <TabBar />}
    </div>
  );
}
