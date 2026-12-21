import { applyBudgetAction } from "@/app/actions";
import { getEstimate } from "@/lib/data";
import { formatWon } from "@/lib/format";
import { getSessionUser } from "@/lib/session";
import { notFound, redirect } from "next/navigation";

export default async function AiEstimateResultPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/ai-estimate");
  const { id } = await params;
  const estimate = await getEstimate(id);
  if (!estimate || estimate.user_id !== user.id) notFound();
  return (
    <main className="page">
      <div className="container panel">
        <h1 className="page-title">단가 분석 리포트</h1>
        <p className="page-sub">{estimate.prompt}</p>
        <table className="table">
          <thead>
            <tr>
              <th>기능</th>
              <th>설명</th>
              <th>단가</th>
              <th>근거</th>
            </tr>
          </thead>
          <tbody>
            {estimate.items.map((item) => (
              <tr key={item.name}>
                <td>{item.name}</td>
                <td>{item.description}</td>
                <td>{formatWon(item.amount)}</td>
                <td>{item.rationale}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <h2>전체 예상 총 단가 {formatWon(estimate.total_amount)}</h2>
        {estimate.project_id ? (
          <form action={applyBudgetAction}>
            <input type="hidden" name="project_id" value={estimate.project_id} />
            <input type="hidden" name="amount" value={estimate.total_amount} />
            <button className="btn-sm" type="submit">
              예산 반영
            </button>
          </form>
        ) : (
          <a className="btn-sm" href={`/projects/new?budget=${estimate.total_amount}`}>
            이 예산으로 프로젝트 등록
          </a>
        )}
      </div>
    </main>
  );
}
