import Link from "next/link";
import { APPLICATION_STATUS_LABEL } from "@/lib/constants";
import { listContracts, myApplications } from "@/lib/data";
import { formatWon } from "@/lib/format";
import { getSessionUser } from "@/lib/session";
import { redirect } from "next/navigation";

export default async function MyApplicationsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/me/applications");
  const applications = await myApplications(user.id);
  const contracts = await listContracts(user.id);
  return (
    <main className="page">
      <div className="container">
        <h1 className="page-title">내 지원 현황</h1>
        <div className="project-list">
          {applications.length === 0 ? <p className="muted">아직 지원한 프로젝트가 없습니다.</p> : null}
          {applications.map((item) => {
            const contract = contracts.find((row) => row.application_id === item.id);
            return (
              <article className="panel" key={item.id}>
                <h2>
                  <Link href={`/projects/${item.project_id}`}>{item.project?.title ?? "프로젝트"}</Link>
                </h2>
                <p>
                  {APPLICATION_STATUS_LABEL[item.status]} · 제안 {formatWon(item.proposed_amount)}
                </p>
                {contract ? <Link href={`/contracts/${contract.id}`}>계약/합의 보기</Link> : null}
              </article>
            );
          })}
        </div>
      </div>
    </main>
  );
}
