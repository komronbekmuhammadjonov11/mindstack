import { createFileRoute } from "@tanstack/react-router";
import { ModePicker, PalettePicker } from "@/components/theme-picker";

export const Route = createFileRoute("/settings")({ component: SettingsPage });

function SettingsPage() {
  return (
    <>
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Sozlamalar</h1>
      </header>

      <section className="grid gap-6 rounded-2xl border bg-card p-4 md:p-6">
        <h2 className="text-lg font-semibold">Ko'rinish</h2>
        <div className="grid gap-2">
          <h3 className="text-sm font-medium text-muted-foreground">Rejim</h3>
          <ModePicker />
        </div>
        <div className="grid gap-2">
          <h3 className="text-sm font-medium text-muted-foreground">Rang</h3>
          <PalettePicker />
        </div>
      </section>
    </>
  );
}
