import { NextResponse } from "next/server";
import { applyWebhookPayment, findPaymentByOrderId } from "@/lib/data";
import { getTossPayment, isTossConfigured } from "@/lib/toss";

type WebhookBody = {
  eventType?: string;
  data?: {
    paymentKey?: string;
    orderId?: string;
  };
  paymentKey?: string;
  orderId?: string;
};

export async function POST(request: Request) {
  if (!isTossConfigured()) return NextResponse.json({ error: "PG 키가 설정되지 않았습니다." }, { status: 503 });
  const body = (await request.json().catch(() => null)) as WebhookBody | null;
  const paymentKey = body?.data?.paymentKey ?? body?.paymentKey;
  const orderId = body?.data?.orderId ?? body?.orderId;
  if (!paymentKey || !orderId) {
    return NextResponse.json({ error: "웹훅 결제 정보가 부족합니다." }, { status: 400 });
  }

  const stored = await findPaymentByOrderId(orderId);
  if (!stored) return NextResponse.json({ ok: true, ignored: true });

  // 웹훅 본문은 누구나 보낼 수 있으므로 상태와 금액은 PG에서 다시 조회한 값만 씁니다.
  let payment: Awaited<ReturnType<typeof getTossPayment>>;
  try {
    payment = await getTossPayment(paymentKey);
  } catch {
    return NextResponse.json({ error: "PG에서 결제를 확인하지 못했습니다." }, { status: 400 });
  }
  if (payment.orderId !== orderId || payment.totalAmount !== stored.amount) {
    return NextResponse.json({ error: "주문번호 또는 금액이 일치하지 않습니다." }, { status: 400 });
  }

  await applyWebhookPayment(orderId, paymentKey, payment.status ?? "");
  return NextResponse.json({ ok: true });
}
