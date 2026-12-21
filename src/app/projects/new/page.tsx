import { createProjectAction } from "@/app/actions";
import { ProjectForm } from "@/components/projects/project-form";
import { isClientProfileComplete } from "@/lib/data";
import { getSessionUser } from "@/lib/session";
import { redirect } from "next/navigation";

export default async function NewProjectPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; budget?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/projects/new");
  if (!user.profile.role) redirect("/onboarding/role?next=/projects/new");
  if (user.profile.role !== "client") redirect("/projects");
  if (!isClientProfileComplete(user.profile)) redirect("/me/profile?next=/projects/new");
  const params = await searchParams;
  const defaultBudget = params.budget ? Number(params.budget) : undefined;
  return (
    <main className="page">
      <div className="container" style={{ maxWidth: 760 }}>
        <h1 className="page-title">프로젝트 등록</h1>
        <p className="page-sub">기본 정보, 일정 및 예산, 기술 스택을 입력해 주세요.</p>
        {params.error ? <p className="error">{params.error}</p> : null}
        <p>
          <a className="btn-line" href="/ai-estimate">
            AI 단가 분석으로 예산 잡기
          </a>
        </p>
        <ProjectForm action={createProjectAction} submitLabel="등록하기" defaultBudget={defaultBudget} />
      </div>
    </main>
  );
}
