"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { signOutAction } from "@/app/actions";

type HeaderUser = {
  name: string;
  role: "client" | "freelancer" | null;
  unread: number;
} | null;

export function WishketHeader({ html, user }: { html: string; user: HeaderUser }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const header = root.querySelector("header.header");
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

  return <div ref={rootRef} dangerouslySetInnerHTML={{ __html: html }} />;
}
