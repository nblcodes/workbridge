import Link from "next/link";
import {
  approveAction,
  counterAmountAction,
  deliveryAction,
  proposeAmountAction,
  refundAction,
  respondAmountAction,
  retryContractAnchorAction,
  signContractAction,
} from "@/app/actions";
import { SignaturePad } from "@/components/contracts/signature-pad";
import { ensureContractDocument, readContractSignature, verifyContractDocument } from "@/lib/contracts/document";
import { explorerTxUrl, isChainConfigured } from "@/lib/contracts/chain";
import { formatDateTime } from "@/lib/format";
import { CONTRACT_STATUS_LABEL, PAYMENT_STATUS_LABEL, PROJECT_STATUS_LABEL } from "@/lib/constants";
import { getContract, hasReviewed } from "@/lib/data";
import { formatWon } from "@/lib/format";
import { getSessionUser } from "@/lib/session";
import { notFound, redirect } from "next/navigation";

export const maxDuration = 120;

export default async function ContractDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const { error } = await searchParams;
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=/contracts/${id}`);
  const contract = await getContract(user.id, id);
  if (!contract) notFound();
  const isClient = user.id === contract.client_id;
  const isFreelancer = user.id === contract.freelancer_id;
  const reviewed = contract.project?.status === "completed" ? await hasReviewed(user.id, contract.id) : false;
  const turn = contract.negotiation_turn ?? "freelancer";
  const signed = Boolean(contract.client_signed_at && contract.freelancer_signed_at);
  const signatureImages = signed
    ? {
        client: Boolean(await readContractSignature(contract.id, "client")),
        freelancer: Boolean(await readContractSignature(contract.id, "freelancer")),
      }
    : null;
  let document = null;
  let documentError: string | null = null;
  let verification: Awaited<ReturnType<typeof verifyContractDocument>> | null = null;
  if (signed) {
    try {
      document = await ensureContractDocument(user.id, contract.id);
      if (document) verification = await verifyContractDocument(user.id, contract.id);
    } catch (cause) {
      documentError = cause instanceof Error ? cause.message : "계약서 파일을 만들지 못했습니다.";
    }
  }

  return (
    <main className="page">
      <div className="container panel">
        <h1 className="page-title">계약서</h1>
        {error ? <p className="error">{error}</p> : null}
        <p>프로젝트: {contract.project?.title}</p>
        <p>합의 금액: {formatWon(contract.amount)}</p>
        {contract.counter_amount ? <p>카운터 제안: {formatWon(contract.counter_amount)}</p> : null}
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

        {contract.status === "negotiating" && isFreelancer && turn === "freelancer" ? (
          <div className="stack">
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
                  협상 결렬
                </button>
              </form>
            </div>
            <form action={counterAmountAction} className="form-grid">
              <input type="hidden" name="contract_id" value={contract.id} />
              <label>
                카운터 제안 금액
                <input name="counter_amount" type="number" required defaultValue={contract.amount} />
              </label>
              <button className="btn-line" type="submit">
                금액 다시 제안
              </button>
            </form>
          </div>
        ) : null}

        {contract.status === "negotiating" && isClient && turn === "freelancer" ? (
          <p className="notice">프리랜서의 금액 합의 응답을 기다리고 있습니다.</p>
        ) : null}

        {contract.status === "negotiating" && isClient && turn === "client" ? (
          <div className="stack">
            <p className="notice">프리랜서가 {formatWon(contract.counter_amount ?? contract.amount)}을 제안했습니다.</p>
            <div className="row-actions">
              <form action={respondAmountAction}>
                <input type="hidden" name="contract_id" value={contract.id} />
                <input type="hidden" name="accept" value="yes" />
                <button className="btn-sm" type="submit">
                  카운터 금액 동의
                </button>
              </form>
              <form action={respondAmountAction}>
                <input type="hidden" name="contract_id" value={contract.id} />
                <input type="hidden" name="accept" value="no" />
                <button className="btn-line" type="submit">
                  협상 결렬
                </button>
              </form>
            </div>
            <form action={proposeAmountAction} className="form-grid">
              <input type="hidden" name="contract_id" value={contract.id} />
              <label>
                새 합의 금액
                <input name="amount" type="number" required defaultValue={contract.counter_amount ?? contract.amount} />
              </label>
              <button className="btn-line" type="submit">
                다시 제안
              </button>
            </form>
          </div>
        ) : null}

        {contract.status === "negotiating" && isFreelancer && turn === "client" ? (
          <p className="notice">의뢰인의 카운터 응답을 기다리고 있습니다.</p>
        ) : null}

        {contract.status === "signing" &&
        !((isClient && contract.client_signed_at) || (isFreelancer && contract.freelancer_signed_at)) ? (
          <form action={signContractAction}>
            <input type="hidden" name="contract_id" value={contract.id} />
            <label>
              <input type="checkbox" required /> 계약 내용에 동의합니다
            </label>
            <SignaturePad />
          </form>
        ) : null}

        {contract.status === "signing" && ((isClient && contract.client_signed_at) || (isFreelancer && contract.freelancer_signed_at)) ? (
          <p className="notice">서명을 저장했습니다. 상대방 서명을 기다리고 있습니다.</p>
        ) : null}

        {signed ? (
          <div className="signature-preview">
            {(["client", "freelancer"] as const).map((role) => (
              <figure key={role}>
                <figcaption>{role === "client" ? "의뢰인 서명" : "프리랜서 서명"}</figcaption>
                {/* 예전에 체크박스로만 서명한 계약은 이미지가 없습니다. */}
                {signatureImages?.[role] ? (
                  <img src={`/api/contracts/${contract.id}/signature/${role}`} alt="" />
                ) : (
                  <p className="muted">저장된 서명 이미지가 없습니다.</p>
                )}
              </figure>
            ))}
          </div>
        ) : null}

        {signed ? (
          <section className="contract-file">
            <h2>계약서 파일</h2>
            {documentError ? <p className="error">{documentError}</p> : null}
            {document ? (
              <>
                <p>
                  <a className="btn-sm" href={`/api/contracts/${contract.id}/pdf`}>
                    PDF 내려받기
                  </a>
                </p>
                <p className="muted">생성 {formatDateTime(document.generated_at)} · {document.byte_size.toLocaleString("ko-KR")}바이트</p>
                <p className="contract-hash">SHA-256 {document.sha256}</p>
                {document.anchor_status === "anchored" && document.tx_hash ? (
                  <p>
                    {document.chain_name} 블록 {document.block_number?.toLocaleString("ko-KR")}에 해시를 기록했습니다.{" "}
                    <a href={explorerTxUrl(document.tx_hash, document.chain_id)} target="_blank" rel="noreferrer">
                      트랜잭션 보기
                    </a>
                  </p>
                ) : (
                  <p className="notice">{document.anchor_error ?? "블록체인 기록을 준비하고 있습니다."}</p>
                )}
                {verification ? <p className={verification.ok ? "notice" : "error"}>{verification.reason}</p> : null}
                {document.anchor_status !== "anchored" && isChainConfigured() ? (
                  <form action={retryContractAnchorAction}>
                    <input type="hidden" name="contract_id" value={contract.id} />
                    <button className="btn-line" type="submit">
                      블록체인에 다시 기록
                    </button>
                  </form>
                ) : null}
              </>
            ) : null}
          </section>
        ) : null}

        {contract.status === "signed" && isClient && contract.payment?.status === "ready" ? (
          <p>
            <Link className="btn-sm" href={`/payments/${contract.id}`}>
              에스크로 결제하기
            </Link>
          </p>
        ) : null}

        {isFreelancer && contract.project?.status === "in_progress" ? (
          <form action={deliveryAction} className="form-grid">
            <input type="hidden" name="contract_id" value={contract.id} />
            <label>
              납품 내용
              <textarea name="delivery_note" required rows={4} />
            </label>
            <label>
              결과물 URL
              <input name="delivery_url" type="url" placeholder="https://" />
            </label>
            <button className="btn-sm" type="submit">
              납품 요청
            </button>
          </form>
        ) : null}

        {contract.delivery_note ? (
          <div className="notice">
            <p>납품 내용: {contract.delivery_note}</p>
            {contract.delivery_url ? (
              <p>
                <a href={contract.delivery_url} target="_blank" rel="noreferrer">결과물 보기</a>
              </p>
            ) : null}
          </div>
        ) : null}

        {isClient && contract.project?.status === "delivered" ? (
          <form action={approveAction}>
            <input type="hidden" name="contract_id" value={contract.id} />
            <button className="btn-sm" type="submit">
              완료 승인 및 정산
            </button>
          </form>
        ) : null}

        {isClient && contract.payment?.status === "paid" && ["in_progress", "delivered"].includes(contract.project?.status ?? "") ? (
          <form action={refundAction} className="form-grid">
            <input type="hidden" name="contract_id" value={contract.id} />
            <label>
              환불 사유
              <input name="reason" placeholder="환불 사유를 입력해 주세요" />
            </label>
            <button className="btn-line btn-danger" type="submit">
              에스크로 환불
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
