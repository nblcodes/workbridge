"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

const CLIENT_SECTIONS = [
  "projectSubmitted",
  "projectInspection",
  "recruit",
  "meeting",
  "contract",
  "projectComplete",
];

const PARTNER_SECTIONS = [
  "registerProfile",
  "apply",
  "meeting",
  "contract",
  "projectProgress",
  "projectComplete",
];

const BOX_ACTIVE =
  "box-border group flex w-full cursor-pointer items-center border px-6 py-4 relative z-1 border-primary bg-primary-10 hover:bg-primary-10 h-12";
const BOX_IDLE =
  "box-border group flex w-full cursor-pointer items-center border border-w-gray-200 bg-w-white px-6 py-4 hover:bg-w-gray-10 relative -ml-px h-12";

function setBoxTabState(root: HTMLElement, role: "client" | "partner") {
  const items = [...root.querySelectorAll<HTMLElement>('[data-testid^="design-system-boxTab--item-"]')];
  items.forEach((item, index) => {
    const active = (role === "client" && index === 0) || (role === "partner" && index === 1);
    const rounded =
      index === 0 ? " ml-0 rounded-l-xl" : index === items.length - 1 ? " rounded-r-xl" : "";
    item.className = `${active ? BOX_ACTIVE : BOX_IDLE}${rounded}`;
  });
}

function isHowDesktop() {
  return window.matchMedia("(min-width: 960px)").matches;
}

function headerOffset() {
  if (isHowDesktop()) return 0;
  const header = document.querySelector<HTMLElement>(".wk-root .header-nav");
  return header ? Math.round(header.getBoundingClientRect().height) : 65;
}

function tabOffset(panel: HTMLElement) {
  const tab = panel.querySelector<HTMLElement>('[data-testid="design-system-textTab--container"]');
  return headerOffset() + (tab?.offsetHeight ?? 65);
}

function ensureTabPlaceholder(tab: HTMLElement) {
  const prev = tab.previousElementSibling;
  if (prev instanceof HTMLElement && prev.classList.contains("wb-how-tab-placeholder")) {
    return prev;
  }
  const placeholder = document.createElement("div");
  placeholder.className = "wb-how-tab-placeholder";
  tab.parentElement?.insertBefore(placeholder, tab);
  return placeholder;
}

function resetStuckTab(panel: HTMLElement) {
  const tab = panel.querySelector<HTMLElement>('[data-testid="design-system-textTab--container"]');
  const bg = panel.querySelector<HTMLElement>("#sticky-tab-desktop-background");
  const placeholder = panel.querySelector<HTMLElement>(".wb-how-tab-placeholder");
  tab?.classList.remove("wb-how-tab-stuck");
  if (tab) {
    tab.style.top = "";
    tab.style.left = "";
    tab.style.width = "";
  }
  placeholder?.classList.remove("is-active");
  if (placeholder) placeholder.style.height = "";
  bg?.classList.remove("wb-how-sticky-bg-on");
  if (bg) {
    bg.style.top = "";
    bg.style.height = "";
  }
}

function syncStuckTab(panel: HTMLElement) {
  if (panel.hidden) {
    resetStuckTab(panel);
    return;
  }
  const tab = panel.querySelector<HTMLElement>('[data-testid="design-system-textTab--container"]');
  if (!tab) return;
  const bg = panel.querySelector<HTMLElement>("#sticky-tab-desktop-background");
  const placeholder = ensureTabPlaceholder(tab);
  const top = headerOffset();
  const anchor = placeholder.classList.contains("is-active") ? placeholder : tab;
  const stuck = anchor.getBoundingClientRect().top <= top + 0.5;

  if (!stuck) {
    resetStuckTab(panel);
    return;
  }

  const rect = anchor.getBoundingClientRect();
  placeholder.style.height = `${tab.offsetHeight}px`;
  placeholder.classList.add("is-active");
  tab.classList.add("wb-how-tab-stuck");
  tab.style.top = `${top}px`;
  tab.style.left = `${rect.left}px`;
  tab.style.width = `${rect.width}px`;
  if (bg) {
    bg.classList.add("wb-how-sticky-bg-on");
    bg.style.top = `${top}px`;
    bg.style.height = `${tab.offsetHeight}px`;
  }
}

function setStepTabState(panel: HTMLElement, activeIndex: number) {
  panel.querySelectorAll<HTMLElement>('[data-testid^="design-system-textTab--item-"]').forEach((item, index) => {
    const label = item.querySelector<HTMLElement>(":scope > div");
    if (!label) return;
    const active = index === activeIndex;
    label.classList.toggle("text-w-gray-900", active);
    label.classList.toggle("font-medium", active);
    label.classList.toggle("text-w-gray-600", !active);
    label.classList.toggle("font-normal", !active);
    let underbar = panel.querySelector<HTMLElement>(`[data-testid="design-system-textTab--underbar-${index}"]`);
    if (!underbar && label) {
      underbar = document.createElement("span");
      underbar.dataset.testid = `design-system-textTab--underbar-${index}`;
      underbar.className = "absolute bottom-0 left-0 h-0.5 rounded-t-lg transition-all duration-300 ease-out bg-w-gray-900";
      label.appendChild(underbar);
    }
    if (underbar) underbar.style.display = active ? "block" : "none";
  });
}

export function WishketHow({
  clientHtml,
  partnerHtml,
  initialRole,
}: {
  clientHtml: string;
  partnerHtml: string;
  initialRole: "client" | "partner";
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const clientPanel = root.querySelector<HTMLElement>('[data-how-panel="client"]');
    const partnerPanel = root.querySelector<HTMLElement>('[data-how-panel="partner"]');
    if (!clientPanel || !partnerPanel) return;

    const showRole = (role: "client" | "partner") => {
      clientPanel.hidden = role !== "client";
      partnerPanel.hidden = role !== "partner";
      setBoxTabState(clientPanel, role);
      setBoxTabState(partnerPanel, role);
      const panel = role === "client" ? clientPanel : partnerPanel;
      setStepTabState(panel, 0);
      resetStuckTab(clientPanel);
      resetStuckTab(partnerPanel);
    };

    const ensureMobileMenu = (panel: HTMLElement, role: "client" | "partner") => {
      const box = panel.querySelector<HTMLElement>('[data-testid="design-system--selectBox"]');
      if (!box) return;
      const text = box.querySelector<HTMLElement>('[data-testid="design-system--selectBox-text"]');
      if (text) text.textContent = role === "partner" ? "파트너스 이용방법" : "클라이언트 이용방법";
      if (box.parentElement?.querySelector(".wb-how-mobile-menu")) return;
      const menu = document.createElement("div");
      menu.className = "wb-how-mobile-menu";
      menu.hidden = true;
      menu.innerHTML = `
        <button type="button" data-how-role="client">클라이언트 이용방법</button>
        <button type="button" data-how-role="partner">파트너스 이용방법</button>
        <button type="button" data-how-role="grade">파트너 등급</button>
        <button type="button" data-how-role="pricing">이용요금</button>
      `;
      box.parentElement?.appendChild(menu);
    };

    showRole(initialRole);
    ensureMobileMenu(clientPanel, initialRole);
    ensureMobileMenu(partnerPanel, initialRole);

    const sectionsFor = (panel: HTMLElement) =>
      (panel.dataset.howPanel === "partner" ? PARTNER_SECTIONS : CLIENT_SECTIONS)
        .map((id) => panel.querySelector<HTMLElement>(`#${id}`))
        .filter((el): el is HTMLElement => Boolean(el));

    const onScroll = () => {
      const panel = clientPanel.hidden ? partnerPanel : clientPanel;
      syncStuckTab(clientPanel);
      syncStuckTab(partnerPanel);
      const sections = sectionsFor(panel);
      const marker = window.scrollY + tabOffset(panel) + 16;
      let active = 0;
      sections.forEach((section, index) => {
        if (section.offsetTop <= marker) active = index;
      });
      setStepTabState(panel, active);
    };

    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;

      const mobileMenuBtn = target.closest<HTMLElement>("[data-how-role]");
      if (mobileMenuBtn) {
        const next = mobileMenuBtn.dataset.howRole;
        root.querySelectorAll<HTMLElement>(".wb-how-mobile-menu").forEach((menu) => {
          menu.hidden = true;
        });
        if (next === "grade") {
          router.push("/partner-grade");
          return;
        }
        if (next === "pricing") {
          router.push("/pricing");
          return;
        }
        if (next === "client" || next === "partner") {
          showRole(next);
          ensureMobileMenu(clientPanel, next);
          ensureMobileMenu(partnerPanel, next);
          router.replace(next === "partner" ? "/how?role=partner" : "/how");
          window.scrollTo({ top: 0 });
          onScroll();
        }
        return;
      }

      const selectBox = target.closest<HTMLElement>('[data-testid="design-system--selectBox"]');
      if (selectBox) {
        const menu = selectBox.parentElement?.querySelector<HTMLElement>(".wb-how-mobile-menu");
        if (menu) menu.hidden = !menu.hidden;
        return;
      }

      const boxTab = target.closest<HTMLElement>('[data-testid^="design-system-boxTab--item-"]');
      if (boxTab) {
        const id = boxTab.dataset.testid ?? "";
        if (id.endsWith("-0")) {
          showRole("client");
          router.replace("/how");
          window.scrollTo({ top: 0 });
          onScroll();
          return;
        }
        if (id.endsWith("-1")) {
          showRole("partner");
          router.replace("/how?role=partner");
          window.scrollTo({ top: 0 });
          onScroll();
          return;
        }
        if (id.endsWith("-2")) {
          router.push("/partner-grade");
          return;
        }
        if (id.endsWith("-3")) {
          router.push("/pricing");
          return;
        }
        return;
      }

      const stepTab = target.closest<HTMLElement>('[data-testid^="design-system-textTab--item-"]');
      if (stepTab) {
        const panel = stepTab.closest<HTMLElement>("[data-how-panel]");
        if (!panel) return;
        const index = Number((stepTab.dataset.testid ?? "").split("-").pop());
        const section = sectionsFor(panel)[index];
        if (section) {
          const top = section.getBoundingClientRect().top + window.scrollY - tabOffset(panel);
          window.scrollTo({ top, behavior: "smooth" });
          setStepTabState(panel, index);
        }
        return;
      }

      const faq = target.closest<HTMLElement>(".wb-how-faq-item");
      if (faq && target.closest(".cursor-pointer, .wb-how-faq-item")) {
        const open = faq.classList.contains("is-open");
        const group = faq.parentElement;
        group?.querySelectorAll(".wb-how-faq-item").forEach((item) => item.classList.remove("is-open"));
        if (!open) faq.classList.add("is-open");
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
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();
    return () => {
      root.removeEventListener("click", onClick);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [clientHtml, partnerHtml, initialRole, router]);

  return (
    <div className="wb-how antialiased" data-theme="wishket" ref={rootRef}>
      <div className="box-border bg-w-gray-50">
        <div
          className="wb-how-panel"
          data-how-panel="client"
          hidden={initialRole !== "client"}
          dangerouslySetInnerHTML={{ __html: clientHtml }}
        />
        <div
          className="wb-how-panel"
          data-how-panel="partner"
          hidden={initialRole !== "partner"}
          dangerouslySetInnerHTML={{ __html: partnerHtml }}
        />
      </div>
    </div>
  );
}
