import type { ReactNode } from "react";
import { Sidebar, TabBar } from "./navigation";

/** Page frame: sidebar on desktop, tab bar on phones, content in between. */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh">
      <Sidebar />
      {/* Bottom padding keeps content from hiding under the tab bar on phones. */}
      <main className="min-w-0 flex-1 pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
        <div className="mx-auto w-full max-w-3xl px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-6 md:px-8 md:pt-10">
          {children}
        </div>
      </main>
      <TabBar />
    </div>
  );
}
