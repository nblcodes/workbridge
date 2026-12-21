import Link from "next/link";
import {
  approveAction,
  deliveryAction,
  respondAmountAction,
  signContractAction,
} from "@/app/actions";
import { CONTRACT_STATUS_LABEL, PAYMENT_STATUS_LABEL, PROJECT_STATUS_LABEL } from "@/lib/constants";
import { getContract, hasReviewed } from "@/lib/data";
import { formatWon } from "@/lib/format";
import { getSessionUser } from "@/lib/session";
import { notFound, redirect } from "next/navigation";

export default async function ContractDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=/contracts/${id}`);
  const contract = await getContract(user.id, id);
  if (!contract) notFound();
  const isClient = user.id === contract.client_id;
  const isFreelancer = user.id === contract.freelancer_id;
  const reviewed = contract.project?.status === "completed" ? await hasReviewed(user.id, contract.id) : false;

  return (
    <main className="page">
      <div className="container panel">
        <h1 className="page-title">계약서</h1>
        <p>프로젝트: {contract.project?.title}</p>
        <p>합의 금액: {formatWon(contract.amount)}</p>
        <p>기간: {contract.duration_days}일</p>
        <p>
          의뢰인 {contract.client?.name} / 프리랜서 {contract.freelancer?.name}
        </p>
        <p>상태: {CONTRACT_STATUS_LABEL[contract.status] ?? contract.status}</p>
        {contract.project ? <p>프로젝트 상태: {PROJECT_STATUS_LABEL[contract.project.status]}</p> : null}
        <p>
          서명: 의뢰인 {contract.client_signed_at ? "완료" : "대기"} · 프리랜서{" "}
          {contract.freelancer_signed_at ? "완료" : "대기"}
        </p>

        {contract.status === "negotiating" && isFreelancer ? (
          <div className="row-actions">
            <form action={respondAmountAction}>
              <input type="hidden" name="contract_id" value={contract.id} />
              <input type="hidden" name="accept" value="yes" />
              <button className="btn-sm" type="submit">
                합의 금액 동의
              </button>
            </form>
            <form action={respondAmountAction}>
              <input type="hidden" name="contract_id" value={contract.id} />
              <input type="hidden" name="accept" value="no" />
              <button className="btn-line" type="submit">
                거부
              </button>
            </form>
          </div>
        ) : null}

        {contract.status === "signing" &&
        !((isClient && contract.client_signed_at) || (isFreelancer && contract.freelancer_signed_at)) ? (
          <form action={signContractAction}>
            <input type="hidden" name="contract_id" value={contract.id} />
            <label>
              <input type="checkbox" required /> 계약 내용에 동의하고 전자 서명합니다
            </label>
            <div className="row-actions">
              <button className="btn-sm" type="submit">
                서명하기
              </button>
            </div>
          </form>
        ) : null}

        {contract.status === "signed" && isClient && contract.payment?.status === "ready" ? (
          <p>
            <Link className="btn-sm" href={`/payments/${contract.id}`}>
              에스크로 결제하기
            </Link>
          </p>
        ) : null}

        {isFreelancer && contract.project?.status === "in_progress" ? (
          <form action={deliveryAction}>
            <input type="hidden" name="contract_id" value={contract.id} />
            <button className="btn-sm" type="submit">
              납품 요청
            </button>
          </form>
        ) : null}

        {isClient && contract.project?.status === "delivered" ? (
          <form action={approveAction}>
            <input type="hidden" name="contract_id" value={contract.id} />
            <button className="btn-sm" type="submit">
              완료 승인 및 정산
            </button>
          </form>
        ) : null}

        {contract.project?.status === "completed" ? (
          reviewed ? (
            <p className="muted">리뷰를 작성했습니다.</p>
          ) : (
            <p>
              <Link className="btn-sm" href={`/reviews/new/${contract.id}`}>
                리뷰 작성
              </Link>
            </p>
          )
        ) : null}

        {contract.payment ? (
          <p className="muted">
            결제 상태 {PAYMENT_STATUS_LABEL[contract.payment.status] ?? contract.payment.status} · 수수료 {formatWon(contract.payment.fee_amount)} · 정산{" "}
            {formatWon(contract.payment.payout_amount)}
          </p>
        ) : null}
      </div>
    </main>
  );
}
