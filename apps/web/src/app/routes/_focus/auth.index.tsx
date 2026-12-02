import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/pages/auth";

export const Route = createFileRoute("/_focus/auth/")({ component: AuthPage });
