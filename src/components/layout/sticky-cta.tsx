"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export function StickyCta() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 560);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <Link className={`chat-fab${show ? " up" : ""}`} href="/ai-estimate" aria-label="AI 단가 분석">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path d="M5 16.5V7.8A2.8 2.8 0 0 1 7.8 5h8.4A2.8 2.8 0 0 1 19 7.8v5.2a2.8 2.8 0 0 1-2.8 2.8H9l-4 2.7v-2z" stroke="white" strokeWidth="1.7" />
        </svg>
      </Link>
      <div className={`sticky-cta${show ? " show" : ""}`}>
        <div className="container sticky-inner">
          <p>믿을 수 있는 IT 전문가와 지금 바로 매칭 받으세요</p>
          <div className="sticky-actions">
            <Link className="btn-primary" href="/projects/new">
              무료 매칭 시작하기
            </Link>
            <Link className="btn-ghost" href="/ai-estimate">
              견적 상담 신청
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
