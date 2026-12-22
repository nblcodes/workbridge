"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

const BOX_ROUTES = ["/how", "/how?role=partner", "/partner-grade", "/pricing"] as const;
const BOX_LABELS = ["클라이언트 이용방법", "파트너스 이용방법", "파트너 등급", "이용요금"] as const;
const GRADE_SECTIONS = ["partner-grade-intro", "prime-pro", "boost-partner"] as const;

const YEARLY = { corp: "367,500원", personal: "127,500원" };
const MONTHLY = { corp: "490,000원", personal: "170,000원" };

function isDesktop() {
  return window.matchMedia("(min-width: 960px)").matches;
}

function headerOffset() {
  if (isDesktop()) return 0;
  const header = document.querySelector<HTMLElement>(".wk-root .header-nav");
  return header ? Math.round(header.getBoundingClientRect().height) : 65;
}

function tabOffset(root: HTMLElement) {
  const tab = root.querySelector<HTMLElement>('[data-testid="design-system-textTab--container"]');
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

function resetStuckTab(root: HTMLElement) {
  const tab = root.querySelector<HTMLElement>('[data-testid="design-system-textTab--container"]');
  const bg = root.querySelector<HTMLElement>("#sticky-tab-desktop-background");
  const placeholder = root.querySelector<HTMLElement>(".wb-how-tab-placeholder");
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

function syncStuckTab(root: HTMLElement) {
  const tab = root.querySelector<HTMLElement>('[data-testid="design-system-textTab--container"]');
  if (!tab) return;
  const bg = root.querySelector<HTMLElement>("#sticky-tab-desktop-background");
  const placeholder = ensureTabPlaceholder(tab);
  const top = headerOffset();
  const anchor = placeholder.classList.contains("is-active") ? placeholder : tab;
  const stuck = anchor.getBoundingClientRect().top <= top + 0.5;

  if (!stuck) {
    resetStuckTab(root);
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

function setStepTabState(root: HTMLElement, activeIndex: number) {
  root.querySelectorAll<HTMLElement>('[data-testid^="design-system-textTab--item-"]').forEach((item, index) => {
    const label = item.querySelector<HTMLElement>(":scope > div");
    if (!label) return;
    const active = index === activeIndex;
    label.classList.toggle("text-w-gray-900", active);
    label.classList.toggle("font-medium", active);
    label.classList.toggle("text-w-gray-600", !active);
    label.classList.toggle("font-normal", !active);
    const inner = label.querySelector<HTMLElement>(".typo-body14, .font-bold, .font-medium");
    if (inner) {
      inner.classList.toggle("font-bold", active);
      inner.classList.toggle("text-w-gray-900", active);
      inner.classList.toggle("text-w-gray-600", !active);
    }
    let underbar = root.querySelector<HTMLElement>(`[data-testid="design-system-textTab--underbar-${index}"]`);
    if (!underbar) {
      underbar = document.createElement("span");
      underbar.dataset.testid = `design-system-textTab--underbar-${index}`;
      underbar.className = "absolute bottom-0 left-0 h-0.5 rounded-t-lg transition-all duration-300 ease-out bg-w-gray-900";
      label.appendChild(underbar);
    }
    underbar.style.display = active ? "block" : "none";
  });
}

function setPricePanel(root: HTMLElement, index: number) {
  const task = root.querySelector<HTMLElement>("#taskBased")?.parentElement;
  const term = root.querySelector<HTMLElement>("#termBased")?.parentElement;
  if (task) {
    task.classList.toggle("block", index === 0);
    task.classList.toggle("hidden", index !== 0);
  }
  if (term) {
    term.classList.toggle("block", index === 1);
    term.classList.toggle("hidden", index !== 1);
  }
  setStepTabState(root, index);
}

function setBilling(root: HTMLElement, yearly: boolean) {
  const buttons = [...root.querySelectorAll<HTMLButtonElement>("button")].filter((button) => {
    const text = button.textContent ?? "";
    return text.includes("월 결제") || text.includes("연 결제");
  });
  const monthlyBtn = buttons.find((button) => (button.textContent ?? "").includes("월 결제"));
  const yearlyBtn = buttons.find((button) => (button.textContent ?? "").includes("연 결제"));
  const pill = monthlyBtn?.parentElement?.querySelector<HTMLElement>(":scope > div.absolute");

  monthlyBtn?.querySelectorAll("span").forEach((span) => {
    span.classList.toggle("text-gray-900", !yearly);
    span.classList.toggle("text-gray-500", yearly);
  });
  yearlyBtn?.querySelectorAll("span").forEach((span) => {
    span.classList.toggle("text-gray-900", yearly);
    span.classList.toggle("text-gray-500", !yearly);
  });
  const dot = yearlyBtn?.querySelector<HTMLElement>(".rounded-full.bg-gray-900, .bg-gray-900");
  if (dot) {
    dot.classList.toggle("bg-gray-900", yearly);
    dot.classList.toggle("bg-gray-500", !yearly);
  }

  if (pill && monthlyBtn && yearlyBtn) {
    const active = yearly ? yearlyBtn : monthlyBtn;
    pill.style.width = `${active.offsetWidth}px`;
    pill.style.left = `${active.offsetLeft}px`;
  }

  const prices = yearly ? YEARLY : MONTHLY;
  const cards = root.querySelector<HTMLElement>('[data-testid="pricing-cards-container"]');
  const amounts = cards?.querySelectorAll<HTMLElement>(".typo-title24, .desktop\\:typo-title32") ?? [];
  if (amounts[0]) amounts[0].textContent = prices.corp;
  if (amounts[1]) amounts[1].textContent = prices.personal;
  cards?.querySelectorAll<HTMLElement>(".bg-orange-50").forEach((badge) => {
    badge.style.display = yearly ? "" : "none";
  });
}

function toggleFaq(item: HTMLElement) {
  const container = item.parentElement?.querySelector<HTMLElement>('[data-testid="qna-description-container"]');
  if (!container) return;
  const open = container.dataset.open === "true";
  const group = item.closest(".flex.flex-col") ?? item.parentElement?.parentElement;
  group?.querySelectorAll<HTMLElement>('[data-testid="qna-description-container"]').forEach((panel) => {
    panel.dataset.open = "false";
    panel.classList.remove("grid-rows-[1fr]");
    panel.classList.add("grid-rows-[0fr]");
  });
  group?.querySelectorAll<HTMLElement>('[data-testid="boost-qna-item"]').forEach((row) => {
    row.classList.remove("wb-qna-open");
  });
  if (!open) {
    container.dataset.open = "true";
    container.classList.remove("grid-rows-[0fr]");
    container.classList.add("grid-rows-[1fr]");
    item.classList.add("wb-qna-open");
  }
}

export function WishketSupport({
  html,
  page,
}: {
  html: string;
  page: "grade" | "price";
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const ensureMobileMenu = () => {
      const box = root.querySelector<HTMLElement>('[data-testid="design-system--selectBox"]');
      if (!box) return;
      const text = box.querySelector<HTMLElement>('[data-testid="design-system--selectBox-text"]');
      if (text) text.textContent = page === "grade" ? "파트너 등급" : "이용요금";
      if (box.parentElement?.querySelector(".wb-how-mobile-menu")) return;
      const menu = document.createElement("div");
      menu.className = "wb-how-mobile-menu";
      menu.hidden = true;
      menu.innerHTML = BOX_LABELS.map(
        (label, index) => `<button type="button" data-support-route="${BOX_ROUTES[index]}">${label}</button>`,
      ).join("");
      box.parentElement?.appendChild(menu);
    };

    const gradeSections = () =>
      GRADE_SECTIONS.map((id) => root.querySelector<HTMLElement>(`#${id}`)).filter(
        (el): el is HTMLElement => Boolean(el),
      );

    const onScroll = () => {
      syncStuckTab(root);
      if (page !== "grade") return;
      const sections = gradeSections();
      const marker = window.scrollY + tabOffset(root) + 16;
      let active = 0;
      sections.forEach((section, index) => {
        if (section.offsetTop <= marker) active = index;
      });
      setStepTabState(root, active);
    };

    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;

      const mobileBtn = target.closest<HTMLElement>("[data-support-route]");
      if (mobileBtn?.dataset.supportRoute) {
        root.querySelectorAll<HTMLElement>(".wb-how-mobile-menu").forEach((menu) => {
          menu.hidden = true;
        });
        router.push(mobileBtn.dataset.supportRoute);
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
        const index = Number((boxTab.dataset.testid ?? "").split("-").pop());
        const href = BOX_ROUTES[index];
        if (href) router.push(href);
        return;
      }

      const stepTab = target.closest<HTMLElement>('[data-testid^="design-system-textTab--item-"]');
      if (stepTab) {
        const index = Number((stepTab.dataset.testid ?? "").split("-").pop());
        if (page === "price") {
          setPricePanel(root, index);
          window.scrollTo({ top: 0 });
          return;
        }
        const section = gradeSections()[index];
        if (section) {
          const top = section.getBoundingClientRect().top + window.scrollY - tabOffset(root);
          window.scrollTo({ top, behavior: "smooth" });
          setStepTabState(root, index);
        }
        return;
      }

      const faq = target.closest<HTMLElement>('[data-testid="boost-qna-item"]');
      if (faq) {
        toggleFaq(faq);
        return;
      }

      const billingBtn = target.closest("button");
      if (billingBtn && ((billingBtn.textContent ?? "").includes("월 결제") || (billingBtn.textContent ?? "").includes("연 결제"))) {
        setBilling(root, (billingBtn.textContent ?? "").includes("연 결제"));
        return;
      }

      const link = target.closest("a");
      if (link) {
        const href = link.getAttribute("href");
        if (href?.startsWith("#")) {
          const section = root.querySelector<HTMLElement>(href);
          if (section) {
            event.preventDefault();
            const top = section.getBoundingClientRect().top + window.scrollY - tabOffset(root);
            window.scrollTo({ top, behavior: "smooth" });
          }
          return;
        }
        if (href && href.startsWith("/") && !link.target) {
          event.preventDefault();
          router.push(href);
        }
      }
    };

    ensureMobileMenu();
    if (page === "price") setPricePanel(root, 0);
    if (page === "grade") {
      setStepTabState(root, 0);
      setBilling(root, true);
      if (window.location.hash === "#boost-partner") {
        const section = root.querySelector<HTMLElement>("#boost-partner");
        if (section) {
          const top = section.getBoundingClientRect().top + window.scrollY - tabOffset(root);
          window.scrollTo({ top });
        }
      }
    }

    root.addEventListener("click", onClick);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();
    return () => {
      root.removeEventListener("click", onClick);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [html, page, router]);

  return (
    <div className="wb-how antialiased" data-theme="wishket" ref={rootRef}>
      <div className="box-border bg-w-gray-50" dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}
