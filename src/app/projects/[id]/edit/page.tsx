import Link from "next/link";
import { updateProjectAction } from "@/app/actions";
import { ProjectForm } from "@/components/projects/project-form";
import { getProject } from "@/lib/data";
import { getSessionUser } from "@/lib/session";
import { notFound, redirect } from "next/navigation";

export default async function EditProjectPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=/projects/${id}/edit`);
  const project = await getProject(id, user.id);
  if (!project) notFound();
  if (project.client_id !== user.id) redirect(`/projects/${id}`);
  if (!["scheduled", "recruiting", "closed"].includes(project.status)) redirect(`/projects/${id}`);
  const query = await searchParams;
  return (
    <main className="page">
      <div className="container" style={{ maxWidth: 760 }}>
        <h1 className="page-title">프로젝트 수정</h1>
        {query.error ? <p className="error">{query.error}</p> : null}
        <p>
          <Link className="btn-line" href={`/ai-estimate?project_id=${project.id}`}>
            이 프로젝트를 AI로 단가 분석
          </Link>
        </p>
        <ProjectForm action={updateProjectAction} project={project} submitLabel="저장하기" />
      </div>
    </main>
  );
}
