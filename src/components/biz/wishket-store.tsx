"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

export function WishketStore({ html }: { html: string }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const form = root.querySelector<HTMLFormElement>(".store-search form");
    const onSubmit = (event: Event) => {
      event.preventDefault();
      const input = root.querySelector<HTMLInputElement>("#id_q");
      const q = input?.value.trim().toLowerCase() ?? "";
      root.querySelectorAll<HTMLElement>(".store-list-box").forEach((box) => {
        const text = box.textContent?.toLowerCase() ?? "";
        box.style.display = !q || text.includes(q) ? "" : "none";
      });
    };
    form?.addEventListener("submit", onSubmit);

    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;

      const alliance = target.closest("#request_alliance_form_open_box");
      if (alliance) {
        const box = root.querySelector<HTMLElement>("#request_alliance_form_box");
        if (box) box.style.display = box.style.display === "none" ? "block" : "none";
        return;
      }

      const purchase = target.closest(".purchase-request-btn, #bottom-purchase-btn, .store-booking-link, #make_qna, .interest-btn");
      if (purchase) {
        event.preventDefault();
        router.push("/signup");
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
    return () => {
      form?.removeEventListener("submit", onSubmit);
      root.removeEventListener("click", onClick);
    };
  }, [html, router]);

  return (
    <div className="wk-root store partners-list" ref={rootRef}>
      <div dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}
