import { Link, type LinkProps, useRouterState } from "@tanstack/react-router";
import { GalleryVerticalEnd, Layers, type LucideIcon, Settings } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/utils";

interface NavItem {
  to: LinkProps["to"];
  labelKey: "nav.learn" | "nav.decks" | "nav.settings";
  icon: LucideIcon;
  /** Whether the item owns the current page, including pages nested under it. */
  matches: (pathname: string) => boolean;
}

const ITEMS: NavItem[] = [
  {
    to: "/",
    labelKey: "nav.learn",
    icon: GalleryVerticalEnd,
    matches: (path) => path === "/" || path.startsWith("/stats"),
  },
  {
    to: "/decks",
    labelKey: "nav.decks",
    icon: Layers,
    matches: (path) =>
      path.startsWith("/decks") || path.startsWith("/notes") || path.startsWith("/browse"),
  },
  {
    to: "/settings",
    labelKey: "nav.settings",
    icon: Settings,
    matches: (path) => path.startsWith("/settings"),
  },
];

/** Bottom navigation, on every screen size, within thumb reach on phones. */
export function TabBar() {
  const { t } = useTranslation();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const active = ITEMS.find((item) => item.matches(pathname));

  return (
    <nav
      aria-label={t("nav.label")}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border/60 bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg"
    >
      <div className="mx-auto grid h-[4.25rem] max-w-2xl grid-cols-3">
        {ITEMS.map((item) => {
          const isActive = item === active;
          return (
            <Link
              key={item.labelKey}
              to={item.to}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "group flex flex-col items-center justify-center gap-1 text-[0.7rem] font-semibold tracking-wide text-muted-foreground uppercase transition-colors",
                isActive && "text-primary",
              )}
            >
              <span
                className={cn(
                  "flex h-8 w-14 items-center justify-center rounded-full transition-colors group-hover:bg-muted",
                  isActive && "bg-accent group-hover:bg-accent",
                )}
              >
                <item.icon className="size-5" />
              </span>
              {t(item.labelKey)}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
