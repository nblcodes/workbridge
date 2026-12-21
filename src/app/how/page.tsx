import Link from "next/link";

const steps = [
  {
    title: "회원가입과 역할 선택",
    body: "의뢰인 또는 프리랜서로 가입한 뒤, 프로젝트 등록이나 지원 시점에 프로필을 완성합니다.",
    image: "/images/category-it.svg",
  },
  {
    title: "프로젝트 등록과 AI 견적",
    body: "의뢰인은 프로젝트를 등록하고, 예산이 막막하면 AI 단가 분석으로 기준을 잡을 수 있습니다.",
    image: "/images/category-ai.svg",
  },
  {
    title: "지원자 비교와 계약",
    body: "프리랜서가 지원하면 의뢰인이 한 명을 수락하고, 금액 합의와 전자 서명으로 계약을 체결합니다.",
    image: "/images/category-system.svg",
  },
  {
    title: "에스크로 결제와 상호 평가",
    body: "의뢰인이 대금을 예치하면 작업이 시작되고, 완료 승인 후 정산과 상호 리뷰가 이어집니다.",
    image: "/images/category-maintain.svg",
  },
];

export default function HowPage() {
  return (
    <main className="page">
      <div className="container">
        <div className="toolbar">
          <div>
            <h1 className="page-title">이용방법</h1>
            <p className="page-sub">WorkBridge에서 프로젝트가 진행되는 흐름입니다.</p>
          </div>
          <Link className="btn-sm" href="/projects/new">
            프로젝트 등록
          </Link>
        </div>
        <div className="how-grid">
          {steps.map((step, index) => (
            <article className="panel how-card" key={step.title}>
              <img src={step.image} alt="" />
              <p className="consult-kicker">STEP {index + 1}</p>
              <h2>{step.title}</h2>
              <p>{step.body}</p>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
