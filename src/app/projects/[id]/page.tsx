import Link from "next/link";
import { notFound } from "next/navigation";
import {
  bookmarkAction,
  cancelProjectAction,
  closeProjectAction,
  deleteProjectAction,
} from "@/app/actions";
import { ProjectCard } from "@/components/projects/project-card";
import { PROJECT_STATUS_LABEL, publicRecruitStatus } from "@/lib/constants";
import { getProject, recommendedProjects } from "@/lib/data";
import { formatDate, formatWon } from "@/lib/format";
import { avatarTone, categoryArt } from "@/lib/media";
import { getSessionUser } from "@/lib/session";

export default async function ProjectDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getSessionUser();
  const project = await getProject(id, user?.id);
  if (!project) notFound();
  const recommended = await recommendedProjects(id, user?.id);
  const isOwner = user?.id === project.client_id;
  const recruit = publicRecruitStatus(project.status);
  const canEdit = ["scheduled", "recruiting", "closed"].includes(project.status);
  const canClose = project.status === "scheduled" || project.status === "recruiting";
  const canCancel = ["scheduled", "recruiting", "closed", "contract_pending"].includes(project.status);
  const canDelete = !["contract_pending", "in_progress", "delivered", "completed"].includes(project.status);

  return (
    <main className="page">
      <div className="container two-col">
        <section className="panel">
          <img className="detail-cover" src={categoryArt(project.category)} alt="" />
          <span className={`badge ${recruit}`}>{PROJECT_STATUS_LABEL[isOwner ? project.status : recruit]}</span>
          <h1 className="page-title">{project.title}</h1>
          <p className="meta-line">
            예산 {formatWon(project.budget)} · 기간 {project.duration_days}일 · 지원자 {project.applicant_count}명
          </p>
          <p>{project.description}</p>
          <div>
            {project.skills.map((skill) => (
              <span className="chip" key={skill}>
                {skill}
              </span>
            ))}
          </div>
          <p className="muted">
            모집 {formatDate(project.recruit_start_at)} ~ {formatDate(project.recruit_end_at)}
          </p>
          <div className="row-actions">
            {user?.profile.role === "freelancer" && project.status === "recruiting" ? (
              <Link className="btn-sm" href={`/projects/${project.id}/apply`}>
                지원하기
              </Link>
            ) : null}
            {user?.profile.role === "freelancer" ? (
              <form action={bookmarkAction}>
                <input type="hidden" name="project_id" value={project.id} />
                <button className="btn-line" type="submit">
                  {project.bookmarked ? "북마크 해제" : "북마크"}
                </button>
              </form>
            ) : null}
            {isOwner ? (
              <>
                {canEdit ? (
                  <Link className="btn-line" href={`/projects/${project.id}/edit`}>
                    수정
                  </Link>
                ) : null}
                <Link className="btn-line" href={`/projects/${project.id}/applicants`}>
                  지원자 관리
                </Link>
                {canClose ? (
                  <form action={closeProjectAction}>
                    <input type="hidden" name="id" value={project.id} />
                    <button className="btn-line" type="submit">
                      모집 마감
                    </button>
                  </form>
                ) : null}
                {canCancel ? (
                  <form action={cancelProjectAction}>
                    <input type="hidden" name="id" value={project.id} />
                    <button className="btn-line" type="submit">
                      취소
                    </button>
                  </form>
                ) : null}
                {canDelete ? (
                  <form action={deleteProjectAction}>
                    <input type="hidden" name="id" value={project.id} />
                    <button className="btn-line btn-danger" type="submit">
                      삭제
                    </button>
                  </form>
                ) : null}
              </>
            ) : null}
          </div>
        </section>
        <aside className="panel">
          <h2>클라이언트</h2>
          <div className="client-mini" style={{ margin: "12px 0 16px" }}>
            <span
              className="avatar-dot lg"
              style={{ background: avatarTone(project.client_company ?? project.client_name ?? "C") }}
            >
              {(project.client_company ?? project.client_name ?? "C").slice(0, 1)}
            </span>
            <div>
              <b>{project.client_company ?? project.client_name}</b>
              <p className="muted">프로젝트 의뢰인</p>
            </div>
          </div>
          <Link className="btn-line" href={`/users/${project.client_id}`}>
            프로필 보기
          </Link>
        </aside>
      </div>
      <div className="container" style={{ marginTop: 28 }}>
        <h2>추천 프로젝트</h2>
        <div className="project-list">
          {recommended.map((item) => (
            <ProjectCard key={item.id} project={item} />
          ))}
        </div>
      </div>
    </main>
  );
}
