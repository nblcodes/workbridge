import { estimateAction } from "@/app/actions";
import { getSessionUser } from "@/lib/session";
import { redirect } from "next/navigation";

export default async function AiEstimatePage({
  searchParams,
}: {
  searchParams: Promise<{ prompt?: string; error?: string; project_id?: string }>;
}) {
  const user = await getSessionUser();
  const params = await searchParams;
  if (!user) redirect(`/login?next=/ai-estimate`);
  return (
    <main className="page">
      <div className="container panel" style={{ maxWidth: 760 }}>
        <h1 className="page-title">AI 단가 분석</h1>
        <p className="page-sub">프로젝트 설명을 넣으면 단위 기능별 예상 단가를 산정합니다.</p>
        {params.error ? <p className="error">{params.error}</p> : null}
        <form className="form-grid" action={estimateAction}>
          {params.project_id ? <input type="hidden" name="project_id" value={params.project_id} /> : null}
          <label>
            프로젝트 설명
            <textarea name="prompt" rows={8} required defaultValue={params.prompt} />
          </label>
          <button className="btn-sm" type="submit">
            분석하기
          </button>
        </form>
      </div>
    </main>
  );
}
