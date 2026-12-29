import Link from "next/link";
import { CONTRACT_STATUS_LABEL } from "@/lib/constants";
import { listContracts } from "@/lib/data";
import { formatWon } from "@/lib/format";
import { getSessionUser } from "@/lib/session";
import { redirect } from "next/navigation";

export default async function ContractsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/contracts");
  const contracts = await listContracts(user.id);
  return (
    <main className="page">
      <div className="container">
        <h1 className="page-title">계약</h1>
        <div className="project-list">
          {contracts.length === 0 ? <p className="muted">진행 중인 계약이 없습니다.</p> : null}
          {contracts.map((item) => (
            <article className="panel" key={item.id}>
              <h2>
                <Link href={`/contracts/${item.id}`}>{item.project?.title ?? "계약서"}</Link>
              </h2>
              <p>
                {CONTRACT_STATUS_LABEL[item.status] ?? item.status} · {formatWon(item.amount)}
              </p>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
