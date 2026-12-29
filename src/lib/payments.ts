import "server-only";

import { assertPaymentStoreReady, confirmPayment, getPaymentByOrderId } from "@/lib/data";
import { confirmTossPayment, isTossConfigured } from "@/lib/toss";

export async function approveStoredPayment(userId: string, orderId: string, paymentKey: string, requestedAmount?: number) {
  const detail = await getPaymentByOrderId(userId, orderId);
  if (!detail) throw new Error("결제 정보를 찾을 수 없습니다.");
  if (detail.payment.payer_id !== userId) throw new Error("결제 권한이 없습니다.");
  if (requestedAmount === undefined || requestedAmount !== detail.payment.amount) {
    throw new Error("결제 금액이 계약 금액과 일치하지 않습니다.");
  }
  if (detail.payment.status === "paid" || detail.payment.status === "paid_out") {
    return detail.payment;
  }
  if (detail.payment.status !== "ready" && detail.payment.status !== "failed") {
    throw new Error("결제할 수 있는 상태가 아닙니다.");
  }
  assertPaymentStoreReady();

  if (paymentKey.startsWith("demo-")) {
    if (isTossConfigured()) throw new Error("테스트 PG가 연결되어 있어 데모 결제를 사용할 수 없습니다.");
  } else {
    if (!isTossConfigured()) throw new Error("PG 키가 설정되지 않았습니다.");
    await confirmTossPayment(paymentKey, orderId, detail.payment.amount);
  }

  return confirmPayment(userId, orderId, detail.payment.amount, paymentKey);
}
