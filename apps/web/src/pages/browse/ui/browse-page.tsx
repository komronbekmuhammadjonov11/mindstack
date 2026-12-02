import { Link, useNavigate } from "@tanstack/react-router";
import { useWindowVirtualizer } from "@tanstack/react-virtual";
import { ArrowLeft, Check, ListChecks, Search } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { QueueKind } from "@/entities/card";
import { flattenDeckTree } from "@/entities/deck";
import { BulkActionsBar } from "@/features/bulk-edit-notes";
import { cn } from "@/shared/lib/utils";
import { NativeSelect } from "@/shared/ui/native-select";
import { PageContent } from "@/shared/ui/page-content";
import { TopBar, topBarIconClass } from "@/shared/ui/top-bar";
import {
  DEFAULT_FILTERS,
  type Filters,
  filterRows,
  SORTS,
  STATE_FILTERS,
} from "../model/filter-rows";
import { type BrowseRow, useBrowseRows } from "../model/use-browse-rows";

const ROW_HEIGHT = 68;

const STAGE_COLOR: Record<QueueKind, string> = {
  new: "bg-sky-500",
  learning: "bg-rose-500",
  review: "bg-emerald-500",
};

/** Every card in every deck: search, filter, sort, and act on many at once. */
export function BrowsePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const data = useBrowseRows();
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const listRef = useRef<HTMLDivElement>(null);
  const [listTop, setListTop] = useState(0);

  const rows = data ? filterRows(data.rows, data.decks, filters) : [];
  const virtualizer = useWindowVirtualizer({
    count: rows.length,
    estimateSize: () => ROW_HEIGHT,
    overscan: 8,
    scrollMargin: listTop,
  });

  useLayoutEffect(() => {
    setListTop(listRef.current?.offsetTop ?? 0);
  });

  const set =
    <K extends keyof Filters>(key: K) =>
    (value: Filters[K]) =>
      setFilters((current) => ({ ...current, [key]: value }));

  function toggle(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function stopSelecting() {
    setSelecting(false);
    setSelected(new Set());
  }

  const selectedRows = rows.filter((row) => selected.has(row.id));
  const selectClass =
    "min-w-36 shrink-0 [&_select]:h-10 [&_select]:rounded-full [&_select]:text-sm";

  return (
    <>
      <TopBar
        start={
          <Link to="/decks" aria-label={t("decks.title")} className={topBarIconClass}>
            <ArrowLeft />
          </Link>
        }
        title={t("browse.title")}
        end={
          <button
            type="button"
            aria-pressed={selecting}
            aria-label={t("browse.select")}
            title={t("browse.select")}
            onClick={() => (selecting ? stopSelecting() : setSelecting(true))}
            className={cn(topBarIconClass, selecting && "bg-accent text-accent-foreground")}
          >
            <ListChecks />
          </button>
        }
      />
      <PageContent className={cn("grid gap-3", selecting && "pb-28")}>
        <label className="relative block">
          <span className="sr-only">{t("deck.search")}</span>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={filters.query}
            onChange={(event) => set("query")(event.target.value)}
            placeholder={t("deck.search")}
            className="h-12 w-full rounded-2xl border bg-card pr-4 pl-11 text-base shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          />
        </label>

        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          <NativeSelect
            aria-label={t("browse.deck")}
            value={filters.deckId}
            onChange={(e) => set("deckId")(e.target.value)}
            className={selectClass}
          >
            <option value="">{t("learn.allDecks")}</option>
            {data &&
              flattenDeckTree(data.decks).map(({ deck, depth }) => (
                <option key={deck.id} value={deck.id}>
                  {"  ".repeat(depth)}
                  {deck.name}
                </option>
              ))}
          </NativeSelect>
          <NativeSelect
            aria-label={t("browse.state")}
            value={filters.state}
            onChange={(e) => set("state")(e.target.value as Filters["state"])}
            className={selectClass}
          >
            {STATE_FILTERS.map((value) => (
              <option key={value} value={value}>
                {t(`browse.states.${value}`)}
              </option>
            ))}
          </NativeSelect>
          {data && data.tags.length > 0 && (
            <NativeSelect
              aria-label={t("noteForm.tags")}
              value={filters.tag}
              onChange={(e) => set("tag")(e.target.value)}
              className={selectClass}
            >
              <option value="">{t("browse.allTags")}</option>
              {data.tags.map((tag) => (
                <option key={tag} value={tag}>
                  #{tag}
                </option>
              ))}
            </NativeSelect>
          )}
          <NativeSelect
            aria-label={t("browse.sort")}
            value={filters.sort}
            onChange={(e) => set("sort")(e.target.value as Filters["sort"])}
            className={selectClass}
          >
            {SORTS.map((value) => (
              <option key={value} value={value}>
                {t(`browse.sorts.${value}`)}
              </option>
            ))}
          </NativeSelect>
        </div>

        <div className="flex items-center justify-between px-1 text-sm text-muted-foreground">
          <span>{t("deck.cardCount", { count: rows.length })}</span>
          {selecting && rows.length > 0 && (
            <button
              type="button"
              className="font-medium text-primary"
              onClick={() =>
                setSelected(
                  selected.size === rows.length ? new Set() : new Set(rows.map((row) => row.id)),
                )
              }
            >
              {t(selected.size === rows.length ? "browse.selectNone" : "browse.selectAll")}
            </button>
          )}
        </div>

        {data && rows.length === 0 && (
          <p className="rounded-2xl border border-dashed px-6 py-10 text-center text-sm text-muted-foreground">
            {t(data.rows.length === 0 ? "browse.empty" : "deck.noResults")}
          </p>
        )}

        <div ref={listRef} className="relative" style={{ height: virtualizer.getTotalSize() }}>
          {virtualizer.getVirtualItems().map((item) => {
            const row = rows[item.index];
            if (!row) return null;
            return (
              <div
                key={row.id}
                className="absolute inset-x-0"
                style={{
                  height: item.size,
                  transform: `translateY(${item.start - virtualizer.options.scrollMargin}px)`,
                }}
              >
                <BrowseRowView
                  row={row}
                  selecting={selecting}
                  selected={selected.has(row.id)}
                  onOpen={() =>
                    selecting
                      ? toggle(row.id)
                      : void navigate({ to: "/notes/$noteId", params: { noteId: row.id } })
                  }
                />
              </div>
            );
          })}
        </div>
      </PageContent>

      {selecting && (
        <BulkActionsBar
          noteIds={[...selected]}
          allSuspended={selectedRows.length > 0 && selectedRows.every((row) => row.suspended)}
          onDone={stopSelecting}
          onCancel={stopSelecting}
        />
      )}
    </>
  );
}

function BrowseRowView({
  row,
  selecting,
  selected,
  onOpen,
}: {
  row: BrowseRow;
  selecting: boolean;
  selected: boolean;
  onOpen: () => void;
}) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-pressed={selecting ? selected : undefined}
      className={cn(
        "flex h-[calc(100%-6px)] w-full items-center gap-3 rounded-2xl border bg-card px-3 text-left shadow-xs outline-none transition-colors hover:bg-muted/40 focus-visible:ring-3 focus-visible:ring-ring",
        selected && "border-primary bg-accent/60",
        row.suspended && "opacity-60",
      )}
    >
      {selecting ? (
        <span
          className={cn(
            "flex size-5 shrink-0 items-center justify-center rounded-md border-2",
            selected
              ? "border-primary bg-primary text-primary-foreground"
              : "border-muted-foreground/40",
          )}
        >
          {selected && <Check className="size-3.5" strokeWidth={3} />}
        </span>
      ) : (
        <span
          className={cn("h-9 w-1 shrink-0 rounded-full", STAGE_COLOR[row.stage])}
          title={t(`queue.${row.stage}`)}
        />
      )}
      <span className="grid min-w-0 flex-1">
        <span className="truncate font-semibold">{row.front || "—"}</span>
        <span className="truncate text-sm text-muted-foreground">{row.back}</span>
      </span>
      <span className="flex max-w-[35%] shrink-0 flex-col items-end gap-1">
        <span className="max-w-full truncate rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
          {row.deckName}
        </span>
        {row.suspended && (
          <span className="text-xs text-muted-foreground">{t("notes.suspendedBadge")}</span>
        )}
      </span>
    </button>
  );
}
