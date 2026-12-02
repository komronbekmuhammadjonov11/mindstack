import { createFileRoute } from "@tanstack/react-router";
import { BrowsePage } from "@/pages/browse";

export const Route = createFileRoute("/_shell/browse")({ component: BrowsePage });
