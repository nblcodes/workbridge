import { reviewAction } from "@/app/actions";
import { CLIENT_REVIEW_TAGS, FREELANCER_REVIEW_TAGS } from "@/lib/constants";
import { getContract, hasReviewed } from "@/lib/data";
import { getSessionUser } from "@/lib/session";
import { notFound, redirect } from "next/navigation";

export default async function NewReviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ contractId: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { contractId } = await params;
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=/reviews/new/${contractId}`);
  const contract = await getContract(user.id, contractId);
  if (!contract) notFound();
  const query = await searchParams;
  if (contract.project?.status !== "completed") {
    redirect(`/contracts/${contractId}`);
  }
  if (await hasReviewed(user.id, contractId)) {
    redirect(`/contracts/${contractId}`);
  }
  const tags = user.profile.role === "client" ? CLIENT_REVIEW_TAGS : FREELANCER_REVIEW_TAGS;
  return (
    <main className="page">
      <div className="container panel" style={{ maxWidth: 640 }}>
        <h1 className="page-title">상호 평가</h1>
        {query.error ? <p className="error">{query.error}</p> : null}
        <form className="form-grid" action={reviewAction}>
          <input type="hidden" name="contract_id" value={contractId} />
          <label>
            별점
            <select name="rating" defaultValue="5">
              {[1, 2, 3, 4, 5].map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
          <label>
            리뷰
            <textarea name="content" required rows={5} />
          </label>
          <div>
            {tags.map((tag) => (
              <label key={tag} style={{ display: "inline-flex", gap: 6, marginRight: 10 }}>
                <input type="checkbox" name="tags" value={tag} />
                {tag}
              </label>
            ))}
          </div>
          <button className="btn-sm" type="submit">
            리뷰 등록
          </button>
        </form>
      </div>
    </main>
  );
}
