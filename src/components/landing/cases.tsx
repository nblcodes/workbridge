"use client";

import { useRef } from "react";

const stories = [
  { company: "KT DS", role: "개발센터장 김성우", quote: "검증된 프리랜서 개발자를\n빠르게 구했어요." },
  { company: "CJ ENM", role: "사내 벤처 TF 김윤주", quote: "웹 리뉴얼 외주로 진행하고\n비용 절감했어요." },
  { company: "LG CNS", role: "금융플랫폼 PM 김성규", quote: "프론트엔드부터 AA까지\n한 번에 구했어요." },
  { company: "롯데제과", role: "사내 벤처 프로그램", quote: "관련 경험이 많은 전문가를\n빠르게 만났어요." },
];

export function Cases() {
  const row = useRef<HTMLDivElement>(null);
  return (
    <section className="cases" id="cases">
      <div className="container">
        <div className="cases-head">
          <div>
            <p className="eyebrow">성공사례</p>
            <h2>WorkBridge와 함께 성공한 기업들의 이야기</h2>
          </div>
          <div className="case-nav">
            <button type="button" aria-label="이전 사례" onClick={() => row.current?.scrollBy({ left: -266, behavior: "smooth" })}>
              ‹
            </button>
            <button type="button" aria-label="다음 사례" onClick={() => row.current?.scrollBy({ left: 266, behavior: "smooth" })}>
              ›
            </button>
          </div>
        </div>
        <div className="case-row" ref={row}>
          {stories.map((story) => (
            <article className="case-card" key={story.company}>
              <div className="case-co">{story.company}</div>
              <div className="case-role">{story.role}</div>
              <p className="case-quote">
                {story.quote.split("\n").map((line) => (
                  <span key={line}>
                    {line}
                    <br />
                  </span>
                ))}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
