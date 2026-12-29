"use client";

import { useLayoutEffect, useRef } from "react";
import { useRouter } from "next/navigation";

const TABS = [
  { slug: "brokerage_platform", label: "중개 플랫폼" },
  { slug: "it_service", label: "IT 서비스 구축" },
  { slug: "internal_biz", label: "내부 업무시스템" },
  { slug: "ai_ml", label: "AIㆍ머신러닝" },
  { slug: "commerce", label: "커머스ㆍ쇼핑몰" },
  { slug: "website", label: "웹사이트 제작" },
  { slug: "marketing", label: "마케팅" },
] as const;

const PAGE_SIZE = 12;
const ACTIVE_PAGE = "flex size-10 justify-center rounded-xl p-2 bg-primary-50 text-primary";
const IDLE_PAGE = "text-w-gray-700 flex size-10 justify-center rounded-xl p-2 hover:bg-w-gray-50";

function solutionHref(category: string, page: number) {
  const params = new URLSearchParams();
  if (category !== "brokerage_platform") params.set("category", category);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/solution?${query}` : "/solution";
}

function parseCards(markup: string) {
  if (!markup) return [] as HTMLElement[];
  const temp = document.createElement("div");
  temp.innerHTML = markup.includes("desktop:grid-cols-3")
    ? markup
    : `<div class="desktop:grid-cols-3">${markup}</div>`;
  const grid = temp.querySelector('[class*="desktop:grid-cols-3"]');
  return [...(grid ?? temp).children] as HTMLElement[];
}

function cardLabel(card: HTMLElement) {
  return card.querySelector(".text-w-gray-400")?.textContent?.trim() ?? "";
}

function createCatalog(root: HTMLElement, catalogHtml: string, extraHtml: string) {
  const pool = [...parseCards(catalogHtml), ...parseCards(extraHtml)];
  let filter = "전체";
  let page = 1;

  const grid = () => root.querySelector<HTMLElement>('[class*="desktop:grid-cols-3"]');
  const pager = () => root.querySelector<HTMLElement>('[data-testid="design-system-pagination"]');
  const matched = () => pool.filter((card) => filter === "전체" || cardLabel(card) === filter);

  const renderPager = (totalPages: number) => {
    const pagerEl = pager();
    if (!pagerEl) return;
    const leftSvg =
      pagerEl.querySelector('[data-testid="design-system-pagination-left-arrow"]')?.innerHTML ?? "";
    const rightSvg =
      pagerEl.querySelector('[data-testid="design-system-pagination-right-arrow"]')?.innerHTML ?? "";
    const buttons = [
      `<button class="p-3${page <= 1 ? " invisible" : ""}" data-testid="design-system-pagination-left-arrow">${leftSvg}</button>`,
    ];
    for (let index = 1; index <= totalPages; index += 1) {
      const active = index === page;
      buttons.push(
        `<button class="${active ? ACTIVE_PAGE : IDLE_PAGE}" data-testid="page-${index}"><span class="tracking-default typo-body14${active ? " font-medium" : ""}">${index}</span></button>`,
      );
    }
    buttons.push(
      `<button class="p-3${page >= totalPages ? " invisible" : ""}" data-testid="design-system-pagination-right-arrow">${rightSvg}</button>`,
    );
    pagerEl.innerHTML = buttons.join("");
  };

  const apply = (nextPage: number, nextFilter = filter) => {
    filter = nextFilter || "전체";
    const items = matched();
    const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE) || 1);
    page = Math.min(Math.max(1, nextPage), totalPages);
    grid()?.replaceChildren(...items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE));
    renderPager(totalPages);
    return page;
  };

  const pageFromButton = (button: HTMLElement) => {
    const testId = button.dataset.testid ?? "";
    if (testId === "design-system-pagination-left-arrow") return page - 1;
    if (testId === "design-system-pagination-right-arrow") return page + 1;
    const numbered = testId.match(/^page-(\d+)$/);
    return numbered ? Number(numbered[1]) : 0;
  };

  return {
    apply,
    pageFromButton,
    get filter() {
      return filter;
    },
    get page() {
      return page;
    },
    scrollToList() {
      grid()?.scrollIntoView({ behavior: "smooth", block: "start" });
    },
  };
}

export function WishketSolution({
  html,
  catalogHtml,
  extraHtml = "",
  category,
  page,
}: {
  html: string;
  catalogHtml: string;
  extraHtml?: string;
  category: string;
  page: number;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const catalogRef = useRef<ReturnType<typeof createCatalog> | null>(null);
  const catalogKeyRef = useRef("");
  const filterRef = useRef("전체");

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const key = `${category}:${catalogHtml.length}:${extraHtml.length}`;
    if (catalogKeyRef.current !== key || !catalogRef.current) {
      catalogRef.current = createCatalog(root, catalogHtml, extraHtml);
      catalogKeyRef.current = key;
      filterRef.current = "전체";
    }
    const catalog = catalogRef.current;
    catalog.apply(page, filterRef.current);

    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;

      const tab = target.closest<HTMLElement>('[data-testid^="design-system-textTab--item-"]');
      if (tab) {
        const index = Number((tab.dataset.testid ?? "").split("-").pop());
        const next = TABS[index];
        if (next) {
          router.push(next.slug === "brokerage_platform" ? "/solution" : `/solution?category=${next.slug}`);
        }
        return;
      }

      const chip = target.closest<HTMLElement>('[data-testid="design-system-filter-chip"]');
      if (chip) {
        const label = chip.textContent?.trim() ?? "";
        root.querySelectorAll<HTMLElement>('[data-testid="design-system-filter-chip"]').forEach((item) => {
          const active = item === chip;
          item.classList.toggle("border-primary", active);
          item.querySelector("span")?.classList.toggle("text-primary", active);
          item.querySelector("span")?.classList.toggle("text-w-gray-900", !active);
        });
        filterRef.current = label;
        catalog.apply(1, label);
        if (page !== 1) router.push(solutionHref(category, 1));
        return;
      }

      const pagerButton = target.closest<HTMLElement>('[data-testid="design-system-pagination"] button');
      if (pagerButton) {
        const nextPage = catalog.pageFromButton(pagerButton);
        if (nextPage >= 1 && nextPage !== catalog.page) {
          catalog.apply(nextPage);
          catalog.scrollToList();
          router.push(solutionHref(category, catalog.page));
        }
        return;
      }

      const button = target.closest("button");
      if (button) {
        const text = button.textContent ?? "";
        if (text.includes("상담")) {
          router.push("/signup");
          return;
        }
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
  }, [html, catalogHtml, extraHtml, category, page, router]);

  return (
    <div className="wb-biz antialiased" data-theme="wishket" ref={rootRef}>
      <div className="box-border bg-w-white" dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}
