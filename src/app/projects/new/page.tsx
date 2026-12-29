import Link from "next/link";
import { createProjectAction } from "@/app/actions";
import { ProjectForm } from "@/components/projects/project-form";
import { getEstimate, isClientProfileComplete } from "@/lib/data";
import { getSessionUser } from "@/lib/session";
import { redirect } from "next/navigation";

export default async function NewProjectPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; estimate?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/projects/new");
  if (!user.profile.role) redirect("/onboarding/role?next=/projects/new");
  if (user.profile.role !== "client") redirect("/projects");
  if (!isClientProfileComplete(user.profile)) redirect("/me/profile?next=/projects/new");
  const params = await searchParams;
  const estimate = params.estimate ? await getEstimate(params.estimate) : null;
  const draft =
    estimate?.user_id === user.id
      ? {
          description: estimate.prompt,
          budget: estimate.total_amount,
          category: estimate.details?.category ?? undefined,
          skills: estimate.details?.skills ?? [],
          duration_days: estimate.details?.duration_days ?? undefined,
        }
      : undefined;
  return (
    <main className="page">
      <div className="container" style={{ maxWidth: 760 }}>
        <h1 className="page-title">프로젝트 등록</h1>
        <p className="page-sub">기본 정보, 일정 및 예산, 기술 스택을 입력해 주세요.</p>
        {params.error ? <p className="error">{params.error}</p> : null}
        <p>
          <Link className="btn-line" href="/ai-estimate">
            AI 단가 분석으로 예산 잡기
          </Link>
        </p>
        {draft ? <p className="notice">AI 단가 분석 결과를 채워 두었습니다. 등록하기 전에 내용을 확인해 주세요.</p> : null}
        <ProjectForm action={createProjectAction} submitLabel="등록하기" draft={draft} />
      </div>
    </main>
  );
}
