import type { TelegramLoginInput } from "@flashcard/shared";
import { useEffect, useRef } from "react";

declare global {
  interface Window {
    onMindstackTelegramAuth?: (user: TelegramLoginInput) => void;
  }
}

interface TelegramButtonProps {
  botUsername: string;
  onAuth: (user: TelegramLoginInput) => void;
}

/**
 * The Telegram Login Widget. It only works on the domain set for the bot with /setdomain in
 * @BotFather, so it does not work on localhost.
 */
export function TelegramButton({ botUsername, onAuth }: TelegramButtonProps) {
  const container = useRef<HTMLDivElement>(null);
  const callback = useRef(onAuth);
  useEffect(() => {
    callback.current = onAuth;
  });

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    window.onMindstackTelegramAuth = (user) => callback.current(user);
    // The widget script replaces itself with an iframe where it is inserted, so it is added here
    // rather than through a shared loader.
    const script = document.createElement("script");
    script.src = "https://telegram.org/js/telegram-widget.js?22";
    script.async = true;
    script.setAttribute("data-telegram-login", botUsername);
    script.setAttribute("data-size", "large");
    script.setAttribute("data-radius", "20");
    script.setAttribute("data-request-access", "write");
    script.setAttribute("data-onauth", "onMindstackTelegramAuth(user)");
    element.replaceChildren(script);
    return () => {
      element.replaceChildren();
      delete window.onMindstackTelegramAuth;
    };
  }, [botUsername]);

  return <div ref={container} className="flex min-h-11 w-full justify-center" />;
}
