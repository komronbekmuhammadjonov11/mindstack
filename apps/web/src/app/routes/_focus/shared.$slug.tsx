import { createFileRoute } from "@tanstack/react-router";
import { SharedDeckPage } from "@/pages/shared-deck";

export const Route = createFileRoute("/_focus/shared/$slug")({
  component: function SharedDeckRoute() {
    const { slug } = Route.useParams();
    return <SharedDeckPage key={slug} slug={slug} />;
  },
});
