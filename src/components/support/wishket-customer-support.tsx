"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import searchIndex from "@/components/landing/wishket-markup/cs-search-index.json";

type SearchItem = {
  href: string;
  title: string;
  text: string;
  group: "client" | "partner";
};

const INDEX = searchIndex as SearchItem[];

function mapLocation(href: string) {
  if (href.includes("partner/use-guide")) return "/how?role=partner";
  if (href.includes("use-guide")) return "/how";
  if (href.includes("/customer-support/")) return href.replace(/\/$/, "");
  return href;
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function snippet(text: string, query: string) {
  const lower = text.toLowerCase();
  const at = lower.indexOf(query.toLowerCase());
  const start = Math.max(0, at < 0 ? 0 : at - 40);
  return `${start > 0 ? "…" : ""}${text.slice(start, start + 160)}${text.length > start + 160 ? "…" : ""}`;
}

function renderSearch(root: HTMLElement, query: string, type: string) {
  const q = query.trim();
  const matched = INDEX.filter((item) => {
    if (!q) return false;
    const hay = `${item.title} ${item.text}`.toLowerCase();
    return hay.includes(q.toLowerCase());
  });
  const client = matched.filter((item) => item.group === "client");
  const partner = matched.filter((item) => item.group === "partner");
  const greeting = root.querySelector<HTMLElement>(".greeting");
  const input = root.querySelector<HTMLInputElement>("#searchFaqInput");
  if (greeting) greeting.textContent = q ? `‘${q}’에 대한 검색 결과 (${matched.length}개)` : "검색어를 입력해주세요.";
  if (input) input.value = q;

  const tabs = [...root.querySelectorAll<HTMLElement>(".group-tab")];
  const counts: Record<string, number> = {
    summary: matched.length,
    client: client.length,
    partner: partner.length,
    tips: 0,
  };
  const labels: Record<string, string> = {
    summary: "전체",
    client: "클라이언트 고객센터",
    partner: "파트너스 고객센터",
    tips: "WorkBridge 이용 팁",
  };
  tabs.forEach((tab) => {
    const key = tab.dataset.type ?? "summary";
    tab.textContent = `${labels[key] ?? key}(${counts[key] ?? 0})`;
    tab.classList.toggle("active", key === type);
  });

  const box = root.querySelector<HTMLElement>("#searchResultContainer");
  if (!box) return;

  const section = (title: string, items: SearchItem[], captionClass: string) => {
    const shown = type === "summary" ? items.slice(0, 5) : items;
    if (!shown.length) return "";
    return `<div class="search-result-box"><div class="search-result-title"><p class="body-1-bold text900">${title}</p><p class="caption-1 text500 ${captionClass}">${items.length}개의 검색 결과${type === "summary" && items.length > 5 ? " 중 5개" : ""}</p></div><div class="search-result-summary">${shown
      .map(
        (item) =>
          `<div class="faq-wrap" data-href="${item.href}"><p class="body-2 text900 title">${escapeHtml(item.title)}</p><p class="body-3 text500 contents">${escapeHtml(snippet(item.text, q))}</p></div>`,
      )
      .join("")}</div></div>`;
  };

  if (!q) {
    box.innerHTML = `<div class="search-result-box"><p class="body-2 text700">검색어를 입력해주세요.</p></div>`;
    return;
  }
  if (!matched.length) {
    box.innerHTML = `<div class="search-result-box"><p class="body-2 text700">검색 결과가 없습니다.</p></div>`;
    return;
  }
  if (type === "client") box.innerHTML = section("클라이언트 고객센터", client, "client-result-caption");
  else if (type === "partner") box.innerHTML = section("파트너스 고객센터", partner, "partner-result-caption");
  else if (type === "tips") box.innerHTML = `<div class="search-result-box"><p class="body-2 text700">검색 결과가 없습니다.</p></div>`;
  else {
    box.innerHTML =
      section("클라이언트 고객센터", client, "client-result-caption") +
      section("파트너스 고객센터", partner, "partner-result-caption");
  }
}

export function WishketCustomerSupport({
  html,
  searchQuery,
}: {
  html: string;
  searchQuery?: string;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const runSearch = () => {
      const input = root.querySelector<HTMLInputElement>("#searchFaqInput");
      const q = input?.value.trim() ?? "";
      router.push(`/customer-support/search?q=${encodeURIComponent(q)}`);
    };

    if (searchQuery !== undefined) {
      const params = new URLSearchParams(window.location.search);
      renderSearch(root, searchQuery, params.get("type") || "summary");
    }

    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;

      if (target.closest("[data-cs-search]")) {
        event.preventDefault();
        runSearch();
        return;
      }

      const tab = target.closest<HTMLElement>(".group-tab");
      if (tab && searchQuery !== undefined) {
        const type = tab.dataset.type || "summary";
        renderSearch(root, searchQuery, type);
        return;
      }

      const jump = target.closest<HTMLElement>("[data-href], [data-location]");
      if (jump) {
        const href = jump.dataset.href || jump.dataset.location;
        if (href) {
          event.preventDefault();
          router.push(mapLocation(href));
        }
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

    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Enter") return;
      const target = event.target as HTMLElement | null;
      if (target?.id !== "searchFaqInput") return;
      event.preventDefault();
      runSearch();
    };

    root.addEventListener("click", onClick);
    root.addEventListener("keydown", onKey);
    return () => {
      root.removeEventListener("click", onClick);
      root.removeEventListener("keydown", onKey);
    };
  }, [html, router, searchQuery]);

  return (
    <div className="wk-root customer-support" ref={rootRef}>
      <div dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}
