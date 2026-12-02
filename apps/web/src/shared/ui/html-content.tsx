import { sanitizeHtml } from "@/shared/lib/sanitize-html";

interface HtmlContentProps {
  html: string;
  className?: string;
}

/** Renders user-authored HTML. It is always sanitised, because content can also come from imports. */
export function HtmlContent({ html, className }: HtmlContentProps) {
  return (
    <div
      className={className}
      // biome-ignore lint/security/noDangerouslySetInnerHtml: the HTML is sanitised right here
      dangerouslySetInnerHTML={{ __html: sanitizeHtml(html) }}
    />
  );
}
