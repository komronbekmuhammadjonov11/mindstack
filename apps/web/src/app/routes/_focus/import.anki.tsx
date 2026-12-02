import { createFileRoute } from "@tanstack/react-router";
import { ImportAnkiPage } from "@/pages/import-anki";

export const Route = createFileRoute("/_focus/import/anki")({ component: ImportAnkiPage });
