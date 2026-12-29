import "server-only";

type TossPaymentResponse = {
  paymentKey?: string;
  orderId?: string;
  status?: string;
  totalAmount?: number;
  code?: string;
  message?: string;
};

export function tossClientKey() {
  return (process.env.NEXT_TOSS_CLIENT_KEY ?? process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY ?? "").trim();
}

export function tossSecretKey() {
  return (process.env.TOSS_SECRET_KEY ?? "").trim();
}

export function tossCheckoutMode(): "widget" | "window" | null {
  const client = tossClientKey();
  const secret = tossSecretKey();
  if (!client.startsWith("test_") || !secret.startsWith("test_")) return null;
  if (client.startsWith("test_gck_") && secret.startsWith("test_gsk_")) return "widget";
  if (client.startsWith("test_ck_") && secret.startsWith("test_sk_")) return "window";
  return null;
}

export function isTossConfigured() {
  return tossCheckoutMode() !== null;
}

function tossAuthHeader() {
  return `Basic ${Buffer.from(`${tossSecretKey()}:`).toString("base64")}`;
}

async function readTossJson(response: Response) {
  return (await response.json()) as TossPaymentResponse;
}

function assertConfirmedPayment(payment: TossPaymentResponse, orderId: string, amount: number) {
  if (payment.orderId !== orderId || payment.totalAmount !== amount) {
    throw new Error("PG 승인 금액이 계약 금액과 일치하지 않습니다.");
  }
  if (payment.status && payment.status !== "DONE") {
    throw new Error("결제가 완료되지 않았습니다.");
  }
}

export async function getTossPayment(paymentKey: string) {
  const response = await fetch(`https://api.tosspayments.com/v1/payments/${encodeURIComponent(paymentKey)}`, {
    headers: { Authorization: tossAuthHeader() },
    cache: "no-store",
  });
  const body = await readTossJson(response);
  if (!response.ok) {
    throw new Error(body.message || "결제 조회에 실패했습니다.");
  }
  return body;
}

export async function cancelTossPayment(paymentKey: string, reason: string) {
  const response = await fetch(`https://api.tosspayments.com/v1/payments/${encodeURIComponent(paymentKey)}/cancel`, {
    method: "POST",
    headers: {
      Authorization: tossAuthHeader(),
      "Content-Type": "application/json",
      "Idempotency-Key": `cancel-${paymentKey}`,
    },
    body: JSON.stringify({ cancelReason: reason }),
    cache: "no-store",
  });
  const body = await readTossJson(response);
  if (response.ok) return body;
  if (body.code === "ALREADY_CANCELED_PAYMENT") {
    return getTossPayment(paymentKey);
  }
  throw new Error(body.message || "PG 환불에 실패했습니다.");
}

export async function confirmTossPayment(paymentKey: string, orderId: string, amount: number) {
  const response = await fetch("https://api.tosspayments.com/v1/payments/confirm", {
    method: "POST",
    headers: {
      Authorization: tossAuthHeader(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ paymentKey, orderId, amount }),
    cache: "no-store",
  });
  const body = await readTossJson(response);
  if (response.ok) {
    assertConfirmedPayment(body, orderId, amount);
    return body;
  }
  if (body.code === "ALREADY_PROCESSED_PAYMENT") {
    const existing = await getTossPayment(paymentKey);
    assertConfirmedPayment(existing, orderId, amount);
    return existing;
  }
  throw new Error(body.message || "PG 승인에 실패했습니다.");
}
