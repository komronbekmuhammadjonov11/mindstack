import { ChevronDown } from "lucide-react";
import { lazy, Suspense, useState } from "react";

// The sheet is opened rarely; its code (and the dialog/drawer it uses) loads on demand.
const loadDialog = () => import("./scope-dialog");
const ScopeDialog = lazy(async () => ({ default: (await loadDialog()).ScopeDialog }));

interface ScopePickerProps {
  value: string | null;
  label: string;
  due: ReadonlyMap<string, number>;
}

/** The deck switcher in the learn screen's top bar. */
export function ScopePicker({ value, label, due }: ScopePickerProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        onPointerEnter={() => void loadDialog()}
        aria-haspopup="dialog"
        className="inline-flex h-10 max-w-full items-center gap-1.5 rounded-full px-3 font-semibold outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
      >
        <span className="truncate">{label}</span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
      </button>
      <Suspense>
        {open && <ScopeDialog open onOpenChange={setOpen} value={value} due={due} />}
      </Suspense>
    </>
  );
}
