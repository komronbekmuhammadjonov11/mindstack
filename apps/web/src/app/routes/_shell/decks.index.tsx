import { createFileRoute } from "@tanstack/react-router";
import { DecksPage } from "@/pages/decks";

export const Route = createFileRoute("/_shell/decks/")({ component: DecksPage });
