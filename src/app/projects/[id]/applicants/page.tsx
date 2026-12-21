import Link from "next/link";
import { acceptAction, rejectAction } from "@/app/actions";
import { APPLICATION_STATUS_LABEL } from "@/lib/constants";
import { getProject, listApplicants } from "@/lib/data";
import { formatWon } from "@/lib/format";
import { getSessionUser } from "@/lib/session";
import { notFound, redirect } from "next/navigation";

export default async function ApplicantsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=/projects/${id}/applicants`);
  const project = await getProject(id, user.id);
  if (!project) notFound();
  if (project.client_id !== user.id) redirect(`/projects/${id}`);
  const applicants = await listApplicants(user.id, id);

  return (
    <main className="page">
      <div className="container">
        <h1 className="page-title">지원자 관리</h1>
        <p className="page-sub">{project.title}</p>
        <div className="project-list">
          {applicants.map((item) => (
            <article className="panel" key={item.id}>
              <h2>
                <Link href={`/users/${item.freelancer_id}`}>{item.freelancer?.name ?? "프리랜서"}</Link>
              </h2>
              <p>{item.cover_letter}</p>
              <p className="muted">
                제안 {formatWon(item.proposed_amount)} · {item.proposed_days}일 · {APPLICATION_STATUS_LABEL[item.status]}
              </p>
              {item.status === "pending" ? (
                <div className="row-actions">
                  <form action={acceptAction} className="row-actions">
                    <input type="hidden" name="application_id" value={item.id} />
                    <input type="hidden" name="project_id" value={id} />
                    <input name="agreed_amount" type="number" defaultValue={item.proposed_amount} />
                    <button className="btn-sm" type="submit">
                      수락
                    </button>
                  </form>
                  <form action={rejectAction}>
                    <input type="hidden" name="application_id" value={item.id} />
                    <input type="hidden" name="project_id" value={id} />
                    <button className="btn-line" type="submit">
                      거절
                    </button>
                  </form>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
