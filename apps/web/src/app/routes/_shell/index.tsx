import { createFileRoute } from "@tanstack/react-router";
import { LearnPage } from "@/pages/learn";

// Route files only wire a URL to a page. Page logic lives in src/pages.
export const Route = createFileRoute("/_shell/")({ component: LearnPage });
