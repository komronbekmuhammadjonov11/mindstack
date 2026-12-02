import type { ReactNode } from "react";
import { cn } from "@/shared/lib/utils";

/** The centred content column below the top bar. */
export function PageContent({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <main className={cn("mx-auto w-full max-w-2xl px-4 pt-5 pb-8", className)}>{children}</main>
  );
}
