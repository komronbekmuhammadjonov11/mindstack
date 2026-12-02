import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useTheme } from "@/shared/theme";
import { loadScript } from "../lib/load-script";

interface GoogleIdentity {
  accounts: {
    id: {
      initialize(options: {
        client_id: string;
        callback: (response: { credential: string }) => void;
      }): void;
      renderButton(element: HTMLElement, options: Record<string, string | number>): void;
    };
  };
}

declare global {
  interface Window {
    google?: GoogleIdentity;
  }
}

interface GoogleButtonProps {
  clientId: string;
  onCredential: (credential: string) => void;
}

/** Google's own "Continue with Google" button (Google Identity Services). */
export function GoogleButton({ clientId, onCredential }: GoogleButtonProps) {
  const { i18n } = useTranslation();
  const dark = useTheme((state) => state.resolvedMode === "dark");
  const container = useRef<HTMLDivElement>(null);
  const callback = useRef(onCredential);
  useEffect(() => {
    callback.current = onCredential;
  });

  useEffect(() => {
    let cancelled = false;
    void loadScript("https://accounts.google.com/gsi/client").then(() => {
      const google = window.google;
      if (cancelled || !google || !container.current) return;
      google.accounts.id.initialize({
        client_id: clientId,
        callback: (response) => callback.current(response.credential),
      });
      google.accounts.id.renderButton(container.current, {
        theme: dark ? "filled_black" : "outline",
        size: "large",
        shape: "pill",
        text: "continue_with",
        width: Math.min(400, container.current.clientWidth || 320),
        locale: i18n.language,
      });
    });
    return () => {
      cancelled = true;
    };
  }, [clientId, dark, i18n.language]);

  return <div ref={container} className="flex h-11 w-full justify-center" />;
}
