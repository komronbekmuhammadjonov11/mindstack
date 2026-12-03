import type { ReactNode } from "react";
import { cn } from "@/shared/lib/utils";

/** The centred content column below the top bar. It fades in gently when a screen opens. */
export function PageContent({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <main
      className={cn(
        "mx-auto w-full max-w-2xl animate-in px-4 pt-5 pb-8 duration-300 ease-out fade-in-0 slide-in-from-bottom-1",
        className,
      )}
    >
      {children}
    </main>
  );
}
