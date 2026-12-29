"use client";

import { useEffect } from "react";

export function NotificationLive({ enabled }: { enabled: boolean }) {
  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;

    async function refresh() {
      try {
        const response = await fetch("/api/notifications/unread", { cache: "no-store" });
        if (!response.ok) return;
        const body = (await response.json()) as { count?: number };
        if (cancelled) return;
        const count = body.count ?? 0;
        document.querySelectorAll<HTMLElement>("[data-unread-count]").forEach((node) => {
          node.textContent = count > 0 ? `알림 ${count}` : "알림";
        });
      } catch {
        // Keep the last rendered unread count if polling fails.
      }
    }

    void refresh();
    const timer = window.setInterval(() => void refresh(), 8000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [enabled]);

  return null;
}
