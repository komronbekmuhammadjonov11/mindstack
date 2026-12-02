import { sanitizeHtml } from "@/shared/lib/sanitize-html";
import { useResolvedHtml } from "@/shared/media";

interface HtmlContentProps {
  html: string;
  className?: string;
}

/** Renders user-authored HTML. It is always sanitised, because content can also come from imports. */
export function HtmlContent({ html, className }: HtmlContentProps) {
  // Sanitise first, then swap `media:` refs for object URLs that we create ourselves.
  const safe = useResolvedHtml(sanitizeHtml(html));
  return (
    <div
      className={className}
      // biome-ignore lint/security/noDangerouslySetInnerHtml: the HTML is sanitised right here
      dangerouslySetInnerHTML={{ __html: safe }}
    />
  );
}
