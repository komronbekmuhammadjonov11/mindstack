import { MEDIA_REFERENCE } from "@flashcard/shared";
import { useEffect, useState } from "react";
import { getMediaUrl } from "./media-store";

/**
 * Replaces `media:` image sources with URLs the browser can load. Until a file has been read,
 * its src is left empty so no broken-image icon flashes.
 */
export function useResolvedHtml(html: string): string {
  const ids = [...new Set([...html.matchAll(MEDIA_REFERENCE)].map((match) => match[1] ?? ""))];
  const key = ids.join(",");
  const [resolved, setResolved] = useState<ReadonlyMap<string, string>>(new Map());

  useEffect(() => {
    if (!key) return;
    let cancelled = false;
    void Promise.all(key.split(",").map(async (id) => [id, await getMediaUrl(id)] as const)).then(
      (entries) => {
        if (cancelled) return;
        setResolved(
          new Map(entries.filter((entry): entry is readonly [string, string] => entry[1] !== null)),
        );
      },
    );
    return () => {
      cancelled = true;
    };
  }, [key]);

  if (ids.length === 0) return html;
  return html.replace(MEDIA_REFERENCE, (_, id: string) => resolved.get(id) ?? "");
}
