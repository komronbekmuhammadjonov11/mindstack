import { HtmlContent } from "@/shared/ui/html-content";

/** One side of a card, with typography for the HTML that templates and the editor produce. */
export function CardFace({ html }: { html: string }) {
  return (
    <HtmlContent
      html={html}
      className="text-center text-xl leading-relaxed text-balance break-words sm:text-2xl [&_img]:mx-auto [&_img]:my-3 [&_img]:max-h-64 [&_img]:rounded-2xl [&_img]:object-contain sm:[&_img]:max-h-80 [&_.answer-divider]:my-6 [&_.answer-divider]:border-border [&_.cloze]:font-semibold [&_.cloze]:text-primary [&_ol]:inline-block [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:text-left [&_p+p]:mt-3 [&_ul]:inline-block [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:text-left"
    />
  );
}
