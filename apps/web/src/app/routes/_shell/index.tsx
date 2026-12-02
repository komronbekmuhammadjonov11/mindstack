import { createFileRoute } from "@tanstack/react-router";
import { DecksPage } from "@/pages/decks";

// Route files only wire a URL to a page. Page logic lives in src/pages.
export const Route = createFileRoute("/_shell/")({ component: DecksPage });
