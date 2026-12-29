"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { signOutAction } from "@/app/actions";

type HeaderUser = {
  name: string;
  role: "client" | "freelancer" | null;
  unread: number;
} | null;

function unwrapChrome(html: string, tag: "header" | "footer") {
  const open = html.match(new RegExp(`^<${tag}\\b[^>]*>`));
  const close = `</${tag}>`;
  if (!open || !html.endsWith(close)) return html;
  return html.slice(open[0].length, html.length - close.length);
}

export function WishketHeader({ html, user }: { html: string; user: HeaderUser }) {
  const rootRef = useRef<HTMLElement>(null);
  const router = useRouter();

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const header = root.matches("header.header") ? root : root.querySelector("header.header");
    const nav = root.querySelector<HTMLElement>(".header-nav");
    const dropdown = root.querySelector<HTMLElement>(".dropdown-nav-container");
    const leftNav = root.querySelector(".left-nav");

    const openDropdown = () => dropdown?.classList.add("active");
    const closeDropdown = () => dropdown?.classList.remove("active");

    const onScroll = () => {
      const sticky = window.scrollY > 0;
      nav?.classList.toggle("sticky", sticky);
      if (dropdown) dropdown.style.top = "65px";
    };

    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;

      if (target.closest("[data-logout]")) {
        event.preventDefault();
        void signOutAction();
        return;
      }

      const link = target.closest("a");
      if (!link) return;
      const href = link.getAttribute("href");
      if (href && href.startsWith("/") && !link.target) {
        event.preventDefault();
        link.blur(); // 포커스로 열린 사용자 메뉴를 닫습니다.
        router.push(href);
      }
    };

    leftNav?.addEventListener("mouseenter", openDropdown);
    header?.addEventListener("mouseleave", closeDropdown);
    root.addEventListener("click", onClick);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    return () => {
      leftNav?.removeEventListener("mouseenter", openDropdown);
      header?.removeEventListener("mouseleave", closeDropdown);
      root.removeEventListener("click", onClick);
      window.removeEventListener("scroll", onScroll);
    };
  }, [html, router, user]);

  return <header className="header" ref={rootRef} dangerouslySetInnerHTML={{ __html: unwrapChrome(html, "header") }} />;
}
