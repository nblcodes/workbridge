import { startPaymentAction } from "@/app/actions";
import { TossCheckout } from "@/components/payments/toss-checkout";
import { getPaymentByContract } from "@/lib/data";
import { formatWon } from "@/lib/format";
import { getSessionUser } from "@/lib/session";
import { isTossConfigured, tossCheckoutMode, tossClientKey } from "@/lib/toss";
import { redirect } from "next/navigation";

export default async function PaymentPage({ params }: { params: Promise<{ contractId: string }> }) {
  const { contractId } = await params;
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=/payments/${contractId}`);
  const detail = await getPaymentByContract(user.id, contractId);
  if (!detail) redirect(`/contracts/${contractId}`);
  if (detail.contract.client_id !== user.id) redirect(`/contracts/${contractId}`);
  if (detail.payment.status === "paid" || detail.payment.status === "paid_out") {
    redirect("/payments/history");
  }
  const mode = tossCheckoutMode();
  const clientKey = tossClientKey();

  return (
    <main className="page">
      <div className="container panel" style={{ maxWidth: 640 }}>
        <h1 className="page-title">에스크로 결제</h1>
        <p>{detail.project?.title}</p>
        <p>결제 금액 {formatWon(detail.payment.amount)}</p>
        <p className="muted">주문번호 {detail.payment.order_id}</p>
        {isTossConfigured() && mode ? (
          <>
            <p className="notice">토스페이먼츠 테스트 결제창이 열립니다. 실결제는 발생하지 않습니다.</p>
            <TossCheckout
              mode={mode}
              clientKey={clientKey}
              customerKey={user.id}
              orderId={detail.payment.order_id}
              amount={detail.payment.amount}
              orderName={detail.project?.title ?? "WorkBridge 에스크로 결제"}
              customerName={user.profile.name ?? undefined}
              customerEmail={user.email}
            />
          </>
        ) : (
          <>
            <p className="notice">PG 키가 없으면 테스트용 데모 결제로 승인됩니다. 실결제는 발생하지 않습니다.</p>
            <form action={startPaymentAction}>
              <input type="hidden" name="contract_id" value={contractId} />
              <button className="btn-sm" type="submit">
                테스트 결제 승인
              </button>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
