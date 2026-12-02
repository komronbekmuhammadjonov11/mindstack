import { useEffect, useState } from "react";
import { getMediaUrl } from "./media-store";

/** The URL for a media ID, or null while it loads, when there is no ID, or when the file is missing. */
export function useMediaUrl(id: string | null): string | null {
  const [loaded, setLoaded] = useState<{ id: string; url: string | null } | null>(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    void getMediaUrl(id).then((url) => {
      if (!cancelled) setLoaded({ id, url });
    });
    return () => {
      cancelled = true;
    };
  }, [id]);

  return id && loaded?.id === id ? loaded.url : null;
}
