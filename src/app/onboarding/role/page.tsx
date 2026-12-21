import { chooseRoleAction } from "@/app/actions";
import { getSessionUser } from "@/lib/session";
import { redirect } from "next/navigation";

export default async function RolePage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const params = await searchParams;
  return (
    <main className="page">
      <div className="container panel" style={{ maxWidth: 640 }}>
        <h1 className="page-title">역할을 선택해 주세요</h1>
        <p className="page-sub">의뢰인과 프리랜서 중 하나로 서비스를 이용합니다.</p>
        {params.error ? <p className="error">{params.error}</p> : null}
        <form action={chooseRoleAction} className="form-grid">
          <input type="hidden" name="next" value={params.next ?? "/"} />
          <label>
            <input type="radio" name="role" value="client" required /> 의뢰인 — 프로젝트를 등록하고 전문가를 찾습니다
          </label>
          <label>
            <input type="radio" name="role" value="freelancer" /> 프리랜서 — 프로젝트를 찾고 지원합니다
          </label>
          <button className="btn-sm" type="submit">
            시작하기
          </button>
        </form>
      </div>
    </main>
  );
}
