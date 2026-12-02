import { Link, type LinkProps } from "@tanstack/react-router";
import { Layers, type LucideIcon, Settings } from "lucide-react";

interface NavItem {
  to: LinkProps["to"];
  label: string;
  icon: LucideIcon;
}

const ITEMS: NavItem[] = [
  { to: "/", label: "Decklar", icon: Layers },
  { to: "/settings", label: "Sozlamalar", icon: Settings },
];

/** Desktop: persistent panel on the left. */
export function Sidebar() {
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-1 border-r border-sidebar-border bg-sidebar p-3 text-sidebar-foreground md:flex">
      <div className="flex items-center gap-2 px-2 py-3">
        <img src="/logo.svg" alt="" className="size-7 rounded-lg" />
        <span className="font-semibold tracking-tight">Mindstack</span>
      </div>
      <nav className="grid gap-1" aria-label="Asosiy">
        {ITEMS.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className="flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-[status=active]:bg-sidebar-accent data-[status=active]:text-sidebar-accent-foreground"
          >
            <Icon className="size-4.5" />
            {label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}

/** Phone: at the bottom, within thumb reach. */
export function TabBar() {
  return (
    <nav
      aria-label="Asosiy"
      className="fixed inset-x-0 bottom-0 z-40 flex border-t bg-background/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg md:hidden"
    >
      {ITEMS.map(({ to, label, icon: Icon }) => (
        <Link
          key={to}
          to={to}
          className="flex h-16 flex-1 flex-col items-center justify-center gap-1 text-xs font-medium text-muted-foreground transition-colors data-[status=active]:text-primary"
        >
          <Icon className="size-5.5" />
          {label}
        </Link>
      ))}
    </nav>
  );
}
