"use client";

import { useRef, useState } from "react";

const tabs = ["AI", "중개플랫폼", "커머스·쇼핑몰", "홈페이지·웹사이트", "앱 (APP)", "ERP·CRM", "LMS·강의플랫폼"] as const;
type Tone = "lms" | "sports" | "parking" | "health" | "crypto" | "saas";

const portfolios: Record<(typeof tabs)[number], { title: string; caption: string; fields: string; platform: string; tags: string[]; tone: Tone }[]> = {
  AI: [
    { title: "부트캠프 교육과정 통합 학습관리 플랫폼", caption: "통합 학습관리\n플랫폼 개발", fields: "개발 · 디자인 · 기획", platform: "웹 외 1개", tags: ["PostgreSQL", "OpenCV"], tone: "lms" },
    { title: "스포츠 경기 승부 예측 분석 콘텐츠 구독 플랫폼", caption: "스포츠 분석\n웹 플랫폼", fields: "개발 · 디자인 · 기획", platform: "웹 외 2개", tags: ["PG결제", "TypeScript"], tone: "sports" },
    { title: "AI 기반 암호화폐 실시간 분석·예측 서비스", caption: "실시간 시세 분석\n대시보드", fields: "개발 · 디자인 · 기획", platform: "웹 외 2개", tags: ["Kotlin", "React Native"], tone: "crypto" },
  ],
  중개플랫폼: [
    { title: "예약·결제·정산이 이어지는 매칭 중개 플랫폼", caption: "매칭 중개\n플랫폼", fields: "개발 · 디자인 · 기획", platform: "웹", tags: ["결제", "정산"], tone: "saas" },
    { title: "전문가와 클라이언트를 연결하는 견적 비교 서비스", caption: "견적 비교\n서비스", fields: "개발 · 기획", platform: "웹", tags: ["검색", "리뷰"], tone: "lms" },
  ],
  "커머스·쇼핑몰": [
    { title: "브랜드 상품 전시와 주문을 한 화면에서 보는 쇼핑몰", caption: "커머스\n리뉴얼", fields: "개발 · 디자인", platform: "웹", tags: ["상품", "주문"], tone: "parking" },
  ],
  "홈페이지·웹사이트": [
    { title: "서비스 소개와 도입 문의가 이어지는 기업 홈페이지", caption: "기업 홈페이지\n리뉴얼", fields: "디자인 · 개발", platform: "웹", tags: ["반응형", "SEO"], tone: "saas" },
  ],
  "앱 (APP)": [
    { title: "예약과 알림, 결제까지 담은 고객용 모바일 앱", caption: "고객용\n모바일 앱", fields: "개발 · 디자인", platform: "앱", tags: ["푸시", "결제"], tone: "sports" },
  ],
  "ERP·CRM": [
    { title: "견적부터 정산까지 이어지는 수주 관리 시스템", caption: "수주 관리\n시스템", fields: "개발 · 기획", platform: "웹", tags: ["견적", "정산"], tone: "parking" },
  ],
  "LMS·강의플랫폼": [
    { title: "수강신청, 출석, 과제를 관리하는 학습 플랫폼", caption: "학습 플랫폼\n구축", fields: "개발 · 디자인 · 기획", platform: "웹", tags: ["강의", "과제"], tone: "lms" },
  ],
};

function Thumb({ tone, caption }: { tone: Tone; caption: string }) {
  const light = tone === "parking" || tone === "health";
  return (
    <div className={`thumb ${tone}`}>
      <p className={`shot-caption${light ? " on-light" : ""}`}>
        {caption.split("\n").map((line) => (
          <span key={line}>
            {line}
            <br />
          </span>
        ))}
      </p>
      <div className="side" />
      <div className="panel">
        <div className="bar" />
        <div className="chart" />
      </div>
    </div>
  );
}

export function Portfolio() {
  const [tab, setTab] = useState<(typeof tabs)[number]>("AI");
  const row = useRef<HTMLDivElement>(null);
  return (
    <section className="portfolio" id="portfolio">
      <div className="container">
        <div className="pf-head">
          <div>
            <p className="eyebrow">포트폴리오</p>
            <h2>WorkBridge에서 진행한 포트폴리오를 확인해 보세요</h2>
          </div>
          <a className="more-link" href="/partners">
            파트너 더 보기 ›
          </a>
        </div>
        <div className="tabs" role="tablist">
          {tabs.map((name) => (
            <button key={name} className={`tab${tab === name ? " active" : ""}`} type="button" onClick={() => setTab(name)}>
              {name}
            </button>
          ))}
        </div>
        <div className="pf-slider">
          <button className="arrow left" type="button" aria-label="이전" onClick={() => row.current?.scrollBy({ left: -342, behavior: "smooth" })}>
            ‹
          </button>
          <div className="pf-row" ref={row}>
            {portfolios[tab].map((card) => (
              <article className="pf-card" key={card.title}>
                <div className="pf-visual">
                  <span className="plus">플러스</span>
                  <Thumb tone={card.tone} caption={card.caption} />
                </div>
                <h3>{card.title}</h3>
                <p className="pf-meta">
                  <span>{card.fields}</span>
                  <span>{card.platform}</span>
                </p>
                <div className="pf-tags">
                  {card.tags.map((tag) => (
                    <span className="tag" key={tag}>
                      {tag}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
          <button className="arrow right" type="button" aria-label="다음" onClick={() => row.current?.scrollBy({ left: 342, behavior: "smooth" })}>
            ›
          </button>
        </div>
      </div>
    </section>
  );
}
