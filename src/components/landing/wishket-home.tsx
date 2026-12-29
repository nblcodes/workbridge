"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

type CarouselHandle = {
  step: (dir: number) => void;
  reset: () => void;
  destroy: () => void;
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function bindHorizontalCarousel(
  list: HTMLElement,
  getTrack: () => HTMLElement | null,
  fallbackStep: number,
): CarouselHandle {
  let offset = 0;
  let dragging = false;
  let moved = false;
  let startX = 0;
  let startOffset = 0;
  let pointerId: number | null = null;

  // 목록의 좌우 여백을 뺀 실제 보이는 폭입니다.
  const viewportWidth = () => {
    const style = getComputedStyle(list);
    return list.clientWidth - Number.parseFloat(style.paddingLeft) - Number.parseFloat(style.paddingRight);
  };

  const contentWidth = (track: HTMLElement) => Math.max(track.scrollWidth, track.getBoundingClientRect().width);

  const maxOffset = () => {
    const track = getTrack();
    return track ? Math.max(0, contentWidth(track) - viewportWidth()) : 0;
  };

  const stepSize = () => {
    const track = getTrack();
    const item = track?.querySelector<HTMLElement>(".portfolio-box, .rolling-item");
    if (!item) return fallbackStep;
    const parent = item.parentElement;
    const gap = parent ? Number.parseFloat(getComputedStyle(parent).columnGap || getComputedStyle(parent).gap || "0") : 0;
    return item.getBoundingClientRect().width + (Number.isFinite(gap) ? gap : 24);
  };

  const lockListScroll = () => {
    if (list.scrollLeft !== 0) list.scrollLeft = 0;
  };

  const apply = (next: number, animate: boolean) => {
    const track = getTrack();
    if (!track) return;
    lockListScroll();
    offset = clamp(next, 0, maxOffset());
    track.style.transition = animate ? "transform 0.35s ease" : "none";
    track.style.transform = `translateX(${-offset}px)`;
  };

  const onPointerDown = (event: PointerEvent) => {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest("button")) return;
    dragging = true;
    moved = false;
    startX = event.clientX;
    startOffset = offset;
    pointerId = event.pointerId;
    list.classList.add("is-dragging");
    list.setPointerCapture(event.pointerId);
    apply(offset, false);
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!dragging || pointerId !== event.pointerId) return;
    const delta = event.clientX - startX;
    if (Math.abs(delta) > 4) moved = true;
    apply(startOffset - delta, false);
  };

  const endDrag = (event: PointerEvent) => {
    if (!dragging || pointerId !== event.pointerId) return;
    dragging = false;
    pointerId = null;
    list.classList.remove("is-dragging");
    if (list.hasPointerCapture(event.pointerId)) list.releasePointerCapture(event.pointerId);
    apply(offset, true);
    if (moved) {
      list.dataset.suppressClick = "1";
      window.setTimeout(() => {
        delete list.dataset.suppressClick;
      }, 0);
    }
  };

  const onClickCapture = (event: MouseEvent) => {
    if (list.dataset.suppressClick !== "1") return;
    event.preventDefault();
    event.stopPropagation();
    delete list.dataset.suppressClick;
  };

  const onWheel = (event: WheelEvent) => {
    const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.shiftKey ? event.deltaY : 0;
    if (!horizontal) return;
    event.preventDefault();
    apply(offset + horizontal, false);
  };

  const onDragStart = (event: DragEvent) => {
    event.preventDefault();
  };

  const onResize = () => apply(offset, false);

  list.addEventListener("pointerdown", onPointerDown);
  list.addEventListener("pointermove", onPointerMove);
  list.addEventListener("pointerup", endDrag);
  list.addEventListener("pointercancel", endDrag);
  list.addEventListener("click", onClickCapture, true);
  list.addEventListener("wheel", onWheel, { passive: false });
  list.addEventListener("dragstart", onDragStart);
  list.addEventListener("scroll", lockListScroll);
  window.addEventListener("resize", onResize);
  apply(0, false);

  return {
    step(dir: number) {
      apply(offset + dir * stepSize(), true);
    },
    reset() {
      list.querySelectorAll<HTMLElement>(".rolling-portfolio-content, .rolling-inner").forEach((panel) => {
        panel.style.transition = "";
        panel.style.transform = "";
      });
      apply(0, false);
    },
    destroy() {
      list.removeEventListener("pointerdown", onPointerDown);
      list.removeEventListener("pointermove", onPointerMove);
      list.removeEventListener("pointerup", endDrag);
      list.removeEventListener("pointercancel", endDrag);
      list.removeEventListener("click", onClickCapture, true);
      list.removeEventListener("wheel", onWheel);
      list.removeEventListener("dragstart", onDragStart);
      list.removeEventListener("scroll", lockListScroll);
      window.removeEventListener("resize", onResize);
      list.classList.remove("is-dragging");
      list.querySelectorAll<HTMLElement>(".rolling-portfolio-content, .rolling-inner").forEach((panel) => {
        panel.style.transition = "";
        panel.style.transform = "";
      });
    },
  };
}

export function WishketHome({ html }: { html: string }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const carousel = root.querySelector(".client-logo-carousel");
    if (carousel && !carousel.querySelector(".wk-logo-track")) {
      const track = document.createElement("div");
      track.className = "wk-logo-track";
      const items = [...carousel.querySelectorAll(".logo-item")];
      items.forEach((item) => track.appendChild(item));
      items.forEach((item) => track.appendChild(item.cloneNode(true)));
      carousel.appendChild(track);
    }

    const portfolioList = root.querySelector<HTMLElement>(".wishket-portfolio-block .rolling-portfolio .rolling-list");
    const portfolioTrack = root.querySelector<HTMLElement>("#rollingPortfolio");
    const interviewList = root.querySelector<HTMLElement>(".client-list .rolling-interview .rolling-list");
    const interviewTrack = root.querySelector<HTMLElement>("#rollingInterviewList");
    const portfolioCarousel = portfolioList
      ? bindHorizontalCarousel(
          portfolioList,
          () =>
            portfolioList.querySelector<HTMLElement>(".rolling-portfolio-content.active") ??
            portfolioTrack,
          368,
        )
      : null;
    const interviewCarousel =
      interviewList && interviewTrack ? bindHorizontalCarousel(interviewList, () => interviewTrack, 276) : null;

    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;

      const tab = target.closest<HTMLButtonElement>(".btn-portfolio-tab");
      if (tab) {
        const flag = tab.dataset.tabFlag;
        root.querySelectorAll(".btn-portfolio-tab").forEach((btn) => btn.classList.toggle("active", btn === tab));
        root.querySelectorAll<HTMLElement>(".rolling-portfolio-content").forEach((panel) => {
          panel.classList.toggle("active", panel.dataset.tabFlag === flag);
        });
        portfolioCarousel?.reset();
        return;
      }

      const faqBtn = target.closest(".btn-toggle-question, .question-title-block");
      if (faqBtn) {
        const block = faqBtn.closest(".question-block");
        if (!block) return;
        const open = block.classList.contains("active");
        root.querySelectorAll(".question-block").forEach((item) => item.classList.remove("active"));
        if (!open) block.classList.add("active");
        return;
      }

      if (target.closest("#portfolioPrev, #portfolioNext")) {
        portfolioCarousel?.step(target.closest("#portfolioPrev") ? -1 : 1);
        return;
      }

      if (target.closest("#interviewPrev, #interviewNext")) {
        interviewCarousel?.step(target.closest("#interviewPrev") ? -1 : 1);
        return;
      }

      const processLink = target.closest<HTMLElement>("[data-scroll-href]");
      if (processLink?.dataset.scrollHref) {
        event.preventDefault();
        root.querySelector(`#${processLink.dataset.scrollHref}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }

      if (target.closest(".search-btn")) {
        const value = root.querySelector<HTMLTextAreaElement>(".input-area")?.value.trim() ?? "";
        router.push(value ? `/ai-estimate?prompt=${encodeURIComponent(value)}` : "/ai-estimate");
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

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Enter") return;
      const target = event.target as HTMLElement | null;
      if (!target?.classList.contains("input-area")) return;
      event.preventDefault();
      const value = (target as HTMLTextAreaElement).value.trim();
      router.push(value ? `/ai-estimate?prompt=${encodeURIComponent(value)}` : "/ai-estimate");
    };

    const onScroll = () => {
      const sticky = root.querySelector(".cta-sticky-section");
      sticky?.classList.toggle("show", window.scrollY > 560);
      document.querySelector(".wk-chat-fab")?.classList.toggle("is-up", window.scrollY > 560);

      const steps = [
        { id: "first_desc", img: ".process-img .first", bar: ".progress-bar.first" },
        { id: "second_desc", img: ".process-img .second", bar: ".progress-bar.second" },
        { id: "third_desc", img: ".process-img .third", bar: ".progress-bar.third" },
      ];
      const descEls = steps.map((step) => root.querySelector<HTMLElement>(`#${step.id}`));
      if (descEls.every(Boolean)) {
        const mid = window.scrollY + window.innerHeight / 2;
        const offsetTop = (el: HTMLElement) => el.getBoundingClientRect().top + window.scrollY;
        let active = 0;
        if (mid >= offsetTop(descEls[2]!)) active = 2;
        else if (mid >= offsetTop(descEls[1]!)) active = 1;

        descEls.forEach((el, index) => el?.classList.toggle("active", index <= active));
        steps.forEach((step, index) => {
          root.querySelector(step.img)?.classList.toggle("active", index === active);
          const bar = root.querySelector(step.bar);
          bar?.classList.toggle("active", index === active);
          bar?.classList.toggle("actived", index < active);
        });
      }
    };

    root.addEventListener("click", onClick);
    root.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();
    return () => {
      portfolioCarousel?.destroy();
      interviewCarousel?.destroy();
      root.removeEventListener("click", onClick);
      root.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [html, router]);

  return (
    <>
      <div className="gaia" ref={rootRef} dangerouslySetInnerHTML={{ __html: html }} />
      <Link className="wk-chat-fab" href="/customer-support/client" aria-label="고객센터">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path
            d="M5 16.5V7.8A2.8 2.8 0 0 1 7.8 5h8.4A2.8 2.8 0 0 1 19 7.8v5.2a2.8 2.8 0 0 1-2.8 2.8H9l-4 2.7v-2z"
            stroke="white"
            strokeWidth="1.7"
          />
        </svg>
      </Link>
    </>
  );
}
