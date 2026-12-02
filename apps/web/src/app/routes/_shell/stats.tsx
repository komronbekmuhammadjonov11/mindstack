import { createFileRoute } from "@tanstack/react-router";
import { StatsPage } from "@/pages/stats";

export const Route = createFileRoute("/_shell/stats")({ component: StatsPage });
