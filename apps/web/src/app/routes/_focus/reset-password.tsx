import { createFileRoute } from "@tanstack/react-router";
import { ResetPasswordPage } from "@/pages/auth";

// Opened from the link in the password-reset email.
export const Route = createFileRoute("/_focus/reset-password")({
  validateSearch: (search: Record<string, unknown>) => ({
    token: typeof search.token === "string" ? search.token : "",
  }),
  component: function ResetPasswordRoute() {
    const { token } = Route.useSearch();
    return <ResetPasswordPage token={token} />;
  },
});
