import { NextResponse } from "next/server";
import { approveStoredPayment } from "@/lib/payments";
import { getSessionUser } from "@/lib/session";

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  const body = (await request.json().catch(() => null)) as { paymentKey?: string; orderId?: string; amount?: number } | null;
  if (!body?.paymentKey || !body.orderId || !body.amount) {
    return NextResponse.json({ error: "결제 정보가 부족합니다." }, { status: 400 });
  }

  try {
    const payment = await approveStoredPayment(user.id, body.orderId, body.paymentKey, body.amount);
    return NextResponse.json({ payment });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "결제 승인에 실패했습니다." },
      { status: 400 },
    );
  }
}
