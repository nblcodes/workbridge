"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

export function WishketTrust({ html }: { html: string }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;

      const tab = target.closest<HTMLElement>("[data-content-selector]");
      if (tab?.dataset.contentSelector) {
        const role = tab.dataset.contentSelector;
        root.querySelectorAll("[data-content-selector]").forEach((item) => {
          item.classList.toggle("active", item === tab);
        });
        root.querySelectorAll<HTMLElement>(".data-content-trust-safety").forEach((panel) => {
          panel.classList.toggle("active", panel.id === `${role}_trust_safety`);
        });
        return;
      }

      const faqTitle = target.closest(".frequent-question-title");
      if (faqTitle) {
        const open = faqTitle.classList.contains("active");
        const section = faqTitle.closest(".data-content-trust-safety") ?? root;
        section.querySelectorAll(".frequent-question-title").forEach((item) => item.classList.remove("active"));
        if (!open) faqTitle.classList.add("active");
        return;
      }

      const link = target.closest("a");
      if (link) {
        const href = link.getAttribute("href");
        if (href && href.startsWith("/") && !link.target) {
          event.preventDefault();
          router.push(href);
        }
      }
    };

    root.addEventListener("click", onClick);
    return () => root.removeEventListener("click", onClick);
  }, [html, router]);

  return <div className="wk-root trust-safety" ref={rootRef} dangerouslySetInnerHTML={{ __html: html }} />;
}
