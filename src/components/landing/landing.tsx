import Link from "next/link";
import { Cases } from "@/components/landing/cases";
import { Portfolio } from "@/components/landing/portfolio";

const categories = ["IT 서비스", "업무 시스템", "웹사이트", "AI", "커머스", "클라우드", "컨설팅", "유지보수"];
const logos = ["LG전자", "LG CNS", "kt ds", "LINE", "kakaoVX", "coupang", "toss", "SAMSUNG", "HYUNDAI", "SK telecom"];

export function Landing() {
  return (
    <main id="top">
      <section className="hero">
        <div className="container hero-inner">
          <div>
            <h1 className="hero-title">
              국내 1위, 국내 최대
              <br />
              IT 전문가 매칭 플랫폼 <span className="accent">WorkBridge</span>
            </h1>
            <p className="hero-sub">
              공고 등록 한 번으로 도착하는 제안서, 비교 견적
              <br />
              이제 편하게 선택만 하세요.
            </p>
            <div className="hero-actions">
              <Link className="btn-primary" href="/projects/new">
                무료 매칭 시작하기
              </Link>
              <Link className="btn-ghost" href="/ai-estimate">
                견적 상담 신청
              </Link>
            </div>
          </div>
          <div className="hero-cards">
            <article className="partner-card">
              <div className="pc-main">
                <div className="avatar a">C</div>
                <div>
                  <div className="pc-name">CODES</div>
                  <p className="pc-role">개발 · 법인 사업자</p>
                  <div className="skills">
                    <span className="skill java">JAVA</span>
                    <span className="skill css">CSS</span>
                    <span className="skill ios">IOS</span>
                  </div>
                </div>
              </div>
              <div className="pc-stats">
                <div className="score">
                  ★ <b>4.8점</b>
                </div>
                <div className="stat-line">
                  <span>계약한 프로젝트</span>
                  <b>48건</b>
                </div>
                <div className="stat-line">
                  <span>포트폴리오리뷰</span>
                  <b>80건</b>
                </div>
              </div>
            </article>
            <article className="partner-card">
              <div className="pc-main">
                <div className="avatar b">B</div>
                <div>
                  <div className="pc-name">BUILD</div>
                  <p className="pc-role">개발 · 법인 사업자</p>
                  <div className="skills">
                    <span className="skill css">CSS</span>
                    <span className="skill cpp">C++</span>
                  </div>
                </div>
              </div>
              <div className="pc-stats">
                <div className="score">
                  ★ <b>4.5점</b>
                </div>
                <div className="stat-line">
                  <span>계약한 프로젝트</span>
                  <b>20건</b>
                </div>
                <div className="stat-line">
                  <span>포트폴리오리뷰</span>
                  <b>60건</b>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="logo-strip">
        <p className="logo-caption">100,000+ 기업이 믿고 사용 중인 IT 프로젝트 플랫폼</p>
        <div className="marquee">
          <div className="marquee-track">
            {[...logos, ...logos].map((name, index) => (
              <span className="brand-logo" key={`${name}-${index}`}>
                {name}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="reasons">
        <div className="container reasons-inner">
          <div>
            <h2>
              앞서가는 기업이
              <br />
              WorkBridge를 선택한 이유
            </h2>
          </div>
          <div className="stats">
            <div className="stat">
              <b>138,523명</b>
              <span>국내 최대 IT 프리랜서 풀</span>
            </div>
            <div className="stat">
              <b>24,042개</b>
              <span>국내 최대 개발 회사 풀</span>
            </div>
            <div className="stat">
              <b>9,897억 원</b>
              <span>프로젝트 누적 금액</span>
            </div>
            <div className="stat">
              <b>97%</b>
              <span>유저 만족도</span>
            </div>
          </div>
        </div>
      </section>

      <section className="categories" id="categories">
        <div className="container">
          <p className="eyebrow">IT에 특화된 플랫폼</p>
          <h2>비즈니스에 필요한 모든 IT 프로젝트를 진행할 수 있어요</h2>
          <div className="cat-grid">
            {categories.map((name) => (
              <Link className="cat-card" href={`/projects?category=${encodeURIComponent(name)}`} key={name}>
                <span>{name}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="search-wrap" id="search">
        <div className="container">
          <div className="search-card">
            <p className="eyebrow">AI 단가 분석</p>
            <h2>AI가 예상 견적부터 유사 사례까지 알려드려요</h2>
            <form className="search-box" action="/ai-estimate">
              <input name="prompt" placeholder="만들고 싶은 프로젝트를 입력해 주세요." aria-label="프로젝트 설명" />
              <button className="search-go" type="submit" aria-label="분석">
                ⌕
              </button>
            </form>
            <div className="examples">
              <Link className="example" href="/ai-estimate?prompt=AI 챗봇으로 고객 문의를 자동화 하고 싶습니다.">
                <span className="ex-badge">예시</span>
                <div>AI 챗봇으로 고객 문의를 자동화 하고 싶습니다.</div>
              </Link>
              <Link className="example" href="/ai-estimate?prompt=중개 플랫폼을 만들고 싶어요.">
                <span className="ex-badge">예시</span>
                <div>중개 플랫폼을 만들고 싶어요. 예약·결제 기능 통합 사례와 비용을 알고 싶습니다.</div>
              </Link>
              <Link className="example" href="/projects?q=커머스">
                <span className="ex-badge">예시</span>
                <div>커머스 프로젝트를 찾고 싶습니다.</div>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Portfolio />
      <section className="banner">
        <div className="container banner-inner">
          <p>프로젝트를 등록하면 알맞은 견적과 지원자를 만날 수 있어요.</p>
          <Link className="btn-white" href="/projects/new">
            무료로 프로젝트 등록
          </Link>
        </div>
      </section>

      <section className="worry">
        <div className="container worry-inner">
          <div>
            <h2>
              처음 시작한 IT 프로젝트,
              <br />
              실패할까봐 불안하세요?
            </h2>
            <p>WorkBridge는 에스크로 결제와 상호 평가로 안전한 거래를 돕습니다.</p>
          </div>
        </div>
      </section>

      <section className="appeal" id="appeal">
        <div className="container">
          <div className="appeal-block">
            <div>
              <p className="eyebrow">믿을 수 있는 전문가</p>
              <h3>
                경험부터 실력까지
                <br />
                검증된 파트너
              </h3>
              <p>프로필, 기술 스택, 상호 리뷰를 보고 지원자를 비교할 수 있습니다.</p>
            </div>
            <div className="verify">
              <div className="v-row">◎ 포트폴리오 확인</div>
              <div className="v-row on">
                클라이언트 리뷰 <span className="fit">적합</span>
              </div>
              <div className="v-row">역할 기반 권한</div>
            </div>
          </div>
          <div className="appeal-block">
            <div>
              <p className="eyebrow">안전한 대금보호</p>
              <h3>
                결과물 확인 후 지급하는 대금
                <br />
                에스크로 계약 시스템
              </h3>
              <p>계약 체결 후 플랫폼에 선결제하고, 완료 승인 뒤 수수료를 차감해 정산합니다.</p>
            </div>
            <div className="pay">
              <div className="pay-head">
                <span>홈페이지 제작 프로젝트</span>
                <span className="done">진행 완료</span>
              </div>
              <div className="pay-row">
                <span>금액</span>
                <b>10,000,000원</b>
              </div>
              <div className="pay-chip">
                <span>결과를 확인 후 대금 지급을 승인해 주세요.</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="process" id="process">
        <div className="container">
          <div className="process-head">
            <p className="eyebrow">이용 프로세스</p>
            <h2>IT 프로젝트의 모든 단계를 WorkBridge와 함께하세요</h2>
          </div>
          <div className="process-grid">
            <div>
              <article className="step">
                <div className="step-no">1 프로젝트 의뢰</div>
                <h3>아이디어를 현실로</h3>
                <p>프로젝트를 등록하고 AI 단가 분석으로 예산을 잡을 수 있습니다.</p>
              </article>
              <article className="step">
                <div className="step-no">2 지원자 비교 및 검토</div>
                <h3>딱 맞는 지원자를 비교하세요</h3>
                <p>지원서, 제안 금액, 포트폴리오를 보고 한 명을 수락합니다.</p>
              </article>
              <article className="step">
                <div className="step-no">3 프로젝트 진행</div>
                <h3>안전하게 계약하고 정산하세요</h3>
                <p>금액 합의, 전자 서명, 에스크로 결제, 상호 평가까지 이어집니다.</p>
              </article>
            </div>
          </div>
        </div>
      </section>

      <Cases />

      <section className="faq" id="faq">
        <div className="container faq-inner">
          <h2>자주 묻는 질문</h2>
          <div className="acc">
            <details open>
              <summary>
                프로젝트 등록은 어떻게 하나요?
                <i className="chev" />
              </summary>
              <p>회원가입 후 의뢰인 역할로 기본 정보, 일정·예산, 기술 스택을 입력하면 됩니다.</p>
            </details>
            <details>
              <summary>
                이용요금은 얼마인가요?
                <i className="chev" />
              </summary>
              <p>프로젝트 완료 시 정산 금액의 10%가 플랫폼 수수료로 차감됩니다.</p>
            </details>
            <details>
              <summary>
                결제는 실제로 이루어지나요?
                <i className="chev" />
              </summary>
              <p>MVP에서는 토스페이먼츠 테스트 환경 또는 데모 결제로 흐름만 검증합니다.</p>
            </details>
          </div>
        </div>
      </section>
    </main>
  );
}
