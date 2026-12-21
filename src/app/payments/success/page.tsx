import { getPaymentByOrderId } from "@/lib/data";
import { approveStoredPayment } from "@/lib/payments";
import { getSessionUser } from "@/lib/session";
import { redirect } from "next/navigation";

export default async function PaymentSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ paymentKey?: string; orderId?: string; amount?: string; demo?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const params = await searchParams;
  if (params.orderId) {
    if (!params.demo && params.paymentKey) {
      try {
        await approveStoredPayment(
          user.id,
          params.orderId,
          params.paymentKey,
          params.amount ? Number(params.amount) : undefined,
        );
      } catch {
        redirect("/payments/fail");
      }
    }
    const detail = await getPaymentByOrderId(user.id, params.orderId);
    if (!detail || (detail.payment.status !== "paid" && detail.payment.status !== "paid_out")) {
      redirect("/payments/fail");
    }
  }
  return (
    <main className="page">
      <div className="container panel">
        <h1 className="page-title">결제가 완료되었습니다</h1>
        <p>에스크로에 대금이 보관되었습니다. 프리랜서가 작업을 시작할 수 있습니다.</p>
        <a className="btn-sm" href="/payments/history">
          결제 내역
        </a>
      </div>
    </main>
  );
}
