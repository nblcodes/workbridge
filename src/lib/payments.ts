import "server-only";

import { confirmPayment, getPaymentByOrderId } from "@/lib/data";

export async function approveStoredPayment(userId: string, orderId: string, paymentKey: string, requestedAmount?: number) {
  const detail = await getPaymentByOrderId(userId, orderId);
  if (!detail) throw new Error("결제 정보를 찾을 수 없습니다.");
  if (detail.payment.payer_id !== userId) throw new Error("결제 권한이 없습니다.");
  if (requestedAmount !== undefined && requestedAmount !== detail.payment.amount) {
    throw new Error("결제 금액이 계약 금액과 일치하지 않습니다.");
  }

  const secret = process.env.TOSS_SECRET_KEY;
  if (secret && !paymentKey.startsWith("demo-")) {
    const encoded = Buffer.from(`${secret}:`).toString("base64");
    const response = await fetch("https://api.tosspayments.com/v1/payments/confirm", {
      method: "POST",
      headers: {
        Authorization: `Basic ${encoded}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        paymentKey,
        orderId,
        amount: detail.payment.amount,
      }),
    });
    if (!response.ok) {
      throw new Error("PG 승인에 실패했습니다.");
    }
  }

  return confirmPayment(userId, orderId, detail.payment.amount, paymentKey);
}
