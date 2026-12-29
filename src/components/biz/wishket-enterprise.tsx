"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

function bindReviewCarousel(root: HTMLElement) {
  const section = root.querySelector<HTMLElement>("[class*='bg-enterprise-reviews']");
  const track = section?.querySelector<HTMLElement>(".transition-transform");
  const viewport = track?.parentElement;
  if (!section || !track || !viewport) return () => {};

  const slides = [...track.children] as HTMLElement[];
  const dots = [...section.querySelectorAll<HTMLButtonElement>(".mt-10 button")];
  const arrows = [...section.querySelectorAll<HTMLButtonElement>("button")].filter((button) =>
    button.className.includes("absolute"),
  );
  if (slides.length === 0) return () => {};

  let index = dots.findIndex((dot) => dot.classList.contains("bg-w-white"));
  if (index < 0) index = 0;

  const render = (animate: boolean) => {
    const card = slides[0].getBoundingClientRect().width;
    const gap = Number.parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap || "16") || 16;
    const view = viewport.getBoundingClientRect().width;
    const offset = (view - card) / 2 - index * (card + gap);
    track.style.transition = animate ? "" : "none";
    track.style.transform = `translateX(${offset}px)`;
    if (!animate) {
      requestAnimationFrame(() => {
        track.style.transition = "";
      });
    }
    dots.forEach((dot, dotIndex) => {
      dot.classList.toggle("bg-w-white", dotIndex === index);
      dot.classList.toggle("bg-w-white/20", dotIndex !== index);
    });
    const shift = card / 2 + 8;
    if (arrows[0]) arrows[0].style.left = `calc(50% - ${shift}px)`;
    if (arrows[1]) arrows[1].style.left = `calc(50% + ${shift}px)`;
  };

  const go = (next: number) => {
    index = Math.min(slides.length - 1, Math.max(0, next));
    render(true);
  };

  const onClick = (event: MouseEvent) => {
    const button = (event.target as HTMLElement | null)?.closest("button");
    if (!button || !section.contains(button)) return;
    if (button === arrows[0]) {
      event.preventDefault();
      go(index - 1);
      return;
    }
    if (button === arrows[1]) {
      event.preventDefault();
      go(index + 1);
      return;
    }
    const dotIndex = dots.indexOf(button);
    if (dotIndex >= 0) {
      event.preventDefault();
      go(dotIndex);
    }
  };

  let pointerId: number | null = null;
  let startX = 0;
  let dragged = false;

  const onPointerDown = (event: PointerEvent) => {
    if (event.button !== 0) return;
    if ((event.target as HTMLElement | null)?.closest("button")) return;
    pointerId = event.pointerId;
    startX = event.clientX;
    dragged = false;
    viewport.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: PointerEvent) => {
    if (pointerId !== event.pointerId) return;
    if (Math.abs(event.clientX - startX) > 8) dragged = true;
  };

  const onPointerUp = (event: PointerEvent) => {
    if (pointerId !== event.pointerId) return;
    const delta = event.clientX - startX;
    pointerId = null;
    if (viewport.hasPointerCapture(event.pointerId)) viewport.releasePointerCapture(event.pointerId);
    if (!dragged || Math.abs(delta) < 40) return;
    go(delta < 0 ? index + 1 : index - 1);
  };

  const onResize = () => render(false);

  viewport.style.touchAction = "pan-y";
  section.addEventListener("click", onClick);
  viewport.addEventListener("pointerdown", onPointerDown);
  viewport.addEventListener("pointermove", onPointerMove);
  viewport.addEventListener("pointerup", onPointerUp);
  viewport.addEventListener("pointercancel", onPointerUp);
  window.addEventListener("resize", onResize);
  render(false);

  return () => {
    section.removeEventListener("click", onClick);
    viewport.removeEventListener("pointerdown", onPointerDown);
    viewport.removeEventListener("pointermove", onPointerMove);
    viewport.removeEventListener("pointerup", onPointerUp);
    viewport.removeEventListener("pointercancel", onPointerUp);
    window.removeEventListener("resize", onResize);
    viewport.style.touchAction = "";
  };
}

export function WishketEnterprise({ html }: { html: string }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const unbindCarousel = bindReviewCarousel(root);

    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;

      const faq = target.closest<HTMLElement>(".wb-biz-faq-item");
      if (faq && target.closest(".cursor-pointer, .wb-biz-faq-item")) {
        const open = faq.classList.contains("is-open");
        root.querySelectorAll(".wb-biz-faq-item").forEach((item) => item.classList.remove("is-open"));
        if (!open) faq.classList.add("is-open");
        return;
      }

      const button = target.closest("button");
      if (button) {
        const text = button.textContent ?? "";
        if (text.includes("문의") || text.includes("상담")) {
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
    return () => {
      unbindCarousel();
      root.removeEventListener("click", onClick);
    };
  }, [html, router]);

  return (
    <div className="wb-biz antialiased" data-theme="wishket" ref={rootRef}>
      <div className="box-border bg-w-gray-50" dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}
