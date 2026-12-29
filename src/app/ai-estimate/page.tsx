import { redirect } from "next/navigation";
import { EstimateForm } from "@/components/ai/estimate-form";
import { isAiConfigured } from "@/lib/ai/client";
import { getProject } from "@/lib/data";
import { getSessionUser } from "@/lib/session";

// 도구를 여러 번 호출하므로 서버 액션의 실행 시간을 넉넉히 둡니다.
export const maxDuration = 60;

export default async function AiEstimatePage({
  searchParams,
}: {
  searchParams: Promise<{ prompt?: string; project_id?: string }>;
}) {
  const user = await getSessionUser();
  const params = await searchParams;
  if (!user) {
    const query = new URLSearchParams(Object.entries(params).filter(([, value]) => typeof value === "string"));
    redirect(`/login?next=${encodeURIComponent(query.size ? `/ai-estimate?${query}` : "/ai-estimate")}`);
  }
  const project = params.project_id ? await getProject(params.project_id, user.id) : null;
  const own = project?.client_id === user.id ? project : null;

  return (
    <main className="page">
      <div className="container panel" style={{ maxWidth: 760 }}>
        <h1 className="page-title">AI 단가 분석</h1>
        <p className="page-sub">
          프로젝트 설명을 넣으면 이 플랫폼의 비슷한 프로젝트와 프리랜서 단가를 조회해 기능별 예상 단가를 산정합니다.
        </p>
        {!isAiConfigured() ? (
          <p className="notice">OpenAI 키가 설정되지 않아 지금은 고정된 예시 단가를 보여 줍니다.</p>
        ) : null}
        {user.profile.role && user.profile.role !== "client" ? (
          <p className="error">의뢰인만 AI 단가 분석을 사용할 수 있습니다.</p>
        ) : (
          <EstimateForm
            defaultPrompt={params.prompt ?? (own ? `${own.title}\n\n${own.description}` : "")}
            projectId={own?.id}
          />
        )}
      </div>
    </main>
  );
}
