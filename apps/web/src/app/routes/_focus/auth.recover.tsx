import { createFileRoute } from "@tanstack/react-router";
import { RecoverPage } from "@/pages/auth";

export const Route = createFileRoute("/_focus/auth/recover")({ component: RecoverPage });
