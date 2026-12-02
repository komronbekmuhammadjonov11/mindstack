import { createFileRoute } from "@tanstack/react-router";
import { LibraryPage } from "@/pages/library";

export const Route = createFileRoute("/_focus/library")({ component: LibraryPage });
