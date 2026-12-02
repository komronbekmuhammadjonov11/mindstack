import { Link, type LinkProps, useRouterState } from "@tanstack/react-router";
import { Layers, type LucideIcon, Settings } from "lucide-react";
import { useTranslation } from "react-i18next";

interface NavItem {
  to: LinkProps["to"];
  labelKey: "nav.decks" | "nav.settings";
  icon: LucideIcon;
  /** Whether the item owns the current page, including pages nested under it. */
  matches: (pathname: string) => boolean;
}

const ITEMS: NavItem[] = [
  {
    to: "/",
    labelKey: "nav.decks",
    icon: Layers,
    matches: (path) => path === "/" || path.startsWith("/decks") || path.startsWith("/notes"),
  },
  {
    to: "/settings",
    labelKey: "nav.settings",
    icon: Settings,
    matches: (path) => path.startsWith("/settings"),
  },
];

function useActiveItem() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  return ITEMS.find((item) => item.matches(pathname));
}

/** Desktop: persistent panel on the left. */
export function Sidebar() {
  const { t } = useTranslation();
  const active = useActiveItem();

  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-1 border-r border-sidebar-border bg-sidebar p-3 text-sidebar-foreground md:flex">
      <div className="flex items-center gap-2 px-2 py-3">
        <img src="/logo.svg" alt="" className="size-7 rounded-lg" />
        <span className="font-semibold tracking-tight">Mindstack</span>
      </div>
      <nav className="grid gap-1" aria-label={t("nav.label")}>
        {ITEMS.map((item) => (
          <Link
            key={item.labelKey}
            to={item.to}
            data-active={item === active}
            aria-current={item === active ? "page" : undefined}
            className="flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-[active=true]:bg-sidebar-accent data-[active=true]:text-sidebar-accent-foreground"
          >
            <item.icon className="size-4.5" />
            {t(item.labelKey)}
          </Link>
        ))}
      </nav>
    </aside>
  );
}

/** Phone: at the bottom, within thumb reach. */
export function TabBar() {
  const { t } = useTranslation();
  const active = useActiveItem();

  return (
    <nav
      aria-label={t("nav.label")}
      className="fixed inset-x-0 bottom-0 z-40 flex border-t bg-background/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg md:hidden"
    >
      {ITEMS.map((item) => (
        <Link
          key={item.labelKey}
          to={item.to}
          data-active={item === active}
          aria-current={item === active ? "page" : undefined}
          className="flex h-16 flex-1 flex-col items-center justify-center gap-1 text-xs font-medium text-muted-foreground transition-colors data-[active=true]:text-primary"
        >
          <item.icon className="size-5.5" />
          {t(item.labelKey)}
        </Link>
      ))}
    </nav>
  );
}
