import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { applyBudgetAction } from "@/app/actions";
import { getEstimate } from "@/lib/data";
import { formatWon } from "@/lib/format";
import { getSessionUser } from "@/lib/session";

const TOOL_LABEL: Record<string, string> = {
  search_similar_projects: "비슷한 프로젝트 조회",
  get_market_rates: "프리랜서 단가 조회",
  calculate_total: "금액 계산",
};

export default async function AiEstimateResultPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/ai-estimate");
  const { id } = await params;
  const estimate = await getEstimate(id);
  if (!estimate || estimate.user_id !== user.id) notFound();
  const details = estimate.details;
  const tools = [...new Set(details?.tools ?? [])].map((name) => TOOL_LABEL[name] ?? name);

  return (
    <main className="page">
      <div className="container panel">
        <h1 className="page-title">단가 분석 리포트</h1>
        <p className="page-sub ai-prompt">{estimate.prompt}</p>
        {details?.source === "sample" ? (
          <p className="notice">OpenAI 키 없이 만든 고정 예시입니다. 실제 분석 결과가 아닙니다.</p>
        ) : null}
        {details?.summary ? <p>{details.summary}</p> : null}

        <div className="ai-total">
          <span>전체 예상 총 단가</span>
          <strong>{formatWon(estimate.total_amount)}</strong>
          {details?.duration_days ? <span>예상 기간 {details.duration_days}일</span> : null}
        </div>

        <ul className="ai-items">
          {estimate.items.map((item, index) => (
            <li key={`${index}-${item.name}`}>
              <div className="ai-item-head">
                <b>{item.name}</b>
                <strong>{formatWon(item.amount)}</strong>
              </div>
              <p>{item.description}</p>
              {item.hours && item.hourly_rate ? (
                <p className="muted">
                  {item.hours.toLocaleString("ko-KR")}시간 × 시간당 {formatWon(item.hourly_rate)}
                </p>
              ) : null}
              <p className="muted">근거: {item.rationale}</p>
            </li>
          ))}
        </ul>

        {details?.references.length ? (
          <section className="ai-refs">
            <h2>참고한 프로젝트</h2>
            <ul>
              {details.references.map((item) => (
                <li key={item.id}>
                  <Link href={`/projects/${item.id}`}>{item.title}</Link>
                  <span className="muted">
                    {" "}
                    {formatWon(item.budget)} · {item.duration_days}일
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        {details?.source === "openai" ? (
          <p className="muted">
            {tools.length ? `사용한 도구: ${tools.join(", ")} · ` : ""}모델 {details.model}. AI가 산정한 참고용 금액이며 실제 견적과 다를 수 있습니다.
          </p>
        ) : null}

        <div className="row-actions">
          {estimate.project_id ? (
            <form action={applyBudgetAction}>
              <input type="hidden" name="project_id" value={estimate.project_id} />
              <input type="hidden" name="amount" value={estimate.total_amount} />
              <button className="btn-sm" type="submit">
                예산 반영
              </button>
            </form>
          ) : (
            <Link className="btn-sm" href={`/projects/new?estimate=${estimate.id}`}>
              이 내용으로 프로젝트 등록
            </Link>
          )}
          <Link className="btn-line" href="/ai-estimate">
            다시 분석
          </Link>
        </div>
      </div>
    </main>
  );
}
