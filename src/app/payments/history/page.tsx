import { PAYMENT_STATUS_LABEL } from "@/lib/constants";
import { listPayments } from "@/lib/data";
import { formatWon } from "@/lib/format";
import { getSessionUser } from "@/lib/session";
import { redirect } from "next/navigation";

export default async function PaymentHistoryPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/payments/history");
  const payments = await listPayments(user.id);
  return (
    <main className="page">
      <div className="container panel">
        <h1 className="page-title">결제 내역</h1>
        <table className="table">
          <thead>
            <tr>
              <th>주문번호</th>
              <th>금액</th>
              <th>상태</th>
            </tr>
          </thead>
          <tbody>
            {payments.map((item) => (
              <tr key={item.id}>
                <td>{item.order_id}</td>
                <td>{formatWon(item.amount)}</td>
                <td>{PAYMENT_STATUS_LABEL[item.status] ?? item.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
