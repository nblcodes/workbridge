"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const slides = [
  {
    icon: "/wishket/static/img/client/sticky/img_bubble.png",
    text: "전문 매니저의 상담을 받아보세요.\n적정 견적 안내부터 프로젝트 내용 작성까지 도와드립니다.",
    href: "/ai-estimate",
    cta: "무료로 견적 상담받기",
  },
  {
    icon: "/wishket/static/img/client/sticky/img_folder.png",
    text: "내 프로젝트도 의뢰할 수 있을까?\n프로젝트 정보를 입력하고 비슷한 프로젝트 사례를 받아보세요.",
    href: "/ai-estimate",
    cta: "프로젝트 정보 입력하기",
  },
  {
    icon: "/wishket/static/img/client/sticky/img_project.png",
    text: "아직 의뢰할 준비가 되지 않으셨나요?\n전문가가 필요 기술, 요구사항을 정리해 드려요.",
    href: "/ai-estimate",
    cta: "무료로 상담받기",
  },
];

export function ConsultSticky() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setIndex((value) => (value + 1) % slides.length), 4500);
    return () => window.clearInterval(timer);
  }, []);

  const slide = slides[index];
  return (
    <div className="project-prevent-market-escape-sticky" id="prevent-market-escape-sticky" style={{ left: 0 }}>
      <button
        className="sticky-banner-left-roll"
        style={{ paddingRight: 1 }}
        type="button"
        onClick={() => setIndex((value) => (value + slides.length - 1) % slides.length)}
      >
        <img alt="close" src="/wishket/static/renewal/img/client/roll_left_button_icon.svg" />
      </button>
      <button
        className="sticky-banner-right-roll"
        style={{ paddingLeft: 1 }}
        type="button"
        onClick={() => setIndex((value) => (value + 1) % slides.length)}
      >
        <img alt="right" src="/wishket/static/renewal/img/client/roll_right_button_icon.svg" />
      </button>
      <ul>
        <li>
          <div className="sticky-outer-div">
            <div className="sticky-inner-div">
              <div className="left-contents-div">
                <img alt="" className="sticky-icon" src={slide.icon} />
                <div className="sub-text" style={{ whiteSpace: "pre-line" }}>
                  {slide.text}
                </div>
              </div>
              <div className="right-btn-div">
                <Link href={slide.href}>
                  <button className="btn" type="button">
                    {slide.cta}
                  </button>
                </Link>
              </div>
            </div>
          </div>
        </li>
      </ul>
    </div>
  );
}
