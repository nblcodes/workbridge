import { applyAction } from "@/app/actions";
import { getProject, isFreelancerProfileComplete } from "@/lib/data";
import { getSessionUser } from "@/lib/session";
import { notFound, redirect } from "next/navigation";

export default async function ApplyPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=/projects/${id}/apply`);
  if (user.profile.role !== "freelancer") redirect(`/projects/${id}`);
  if (!isFreelancerProfileComplete(user.profile)) redirect(`/me/profile?next=/projects/${id}/apply`);
  const project = await getProject(id, user.id);
  if (!project) notFound();
  const query = await searchParams;
  return (
    <main className="page">
      <div className="container panel" style={{ maxWidth: 720 }}>
        <h1 className="page-title">{project.title} 지원</h1>
        {query.error ? <p className="error">{query.error}</p> : null}
        <form className="form-grid" action={applyAction}>
          <input type="hidden" name="project_id" value={project.id} />
          <label>
            자기소개
            <textarea name="cover_letter" required rows={6} />
          </label>
          <label>
            예상 단가(원)
            <input name="proposed_amount" type="number" required defaultValue={project.budget} />
          </label>
          <label>
            예상 기간(일)
            <input name="proposed_days" type="number" required defaultValue={project.duration_days} />
          </label>
          <button className="btn-sm" type="submit">
            지원서 제출
          </button>
        </form>
      </div>
    </main>
  );
}
