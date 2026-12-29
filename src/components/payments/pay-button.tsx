"use client";

import { useState } from "react";

type TossPayment = {
  requestPayment: (request: {
    method: "CARD";
    amount: { currency: "KRW"; value: number };
    orderId: string;
    orderName: string;
    successUrl: string;
    failUrl: string;
    customerName?: string;
    customerEmail?: string;
  }) => Promise<void>;
};

declare global {
  interface Window {
    TossPayments?: ((clientKey: string) => {
      payment: (options: { customerKey: string }) => TossPayment;
      widgets: (options: { customerKey: string }) => TossWidgets;
    }) & { ANONYMOUS?: string };
  }
}

type TossWidgets = {
  setAmount: (amount: { currency: "KRW"; value: number }) => Promise<void>;
  renderPaymentMethods: (options: { selector: string; variantKey?: string }) => Promise<{ destroy: () => Promise<void> }>;
  renderAgreement: (options: { selector: string; variantKey?: string }) => Promise<{ destroy: () => Promise<void> }>;
  requestPayment: (request: {
    orderId: string;
    orderName: string;
    successUrl: string;
    failUrl: string;
    customerName?: string;
    customerEmail?: string;
  }) => Promise<void>;
};

function loadToss() {
  if (window.TossPayments) return Promise.resolve();
  return new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[src="https://js.tosspayments.com/v2/standard"]');
    if (existing) {
      if (window.TossPayments) {
        resolve();
        return;
      }
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("결제창을 불러오지 못했습니다.")), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.src = "https://js.tosspayments.com/v2/standard";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("결제창을 불러오지 못했습니다."));
    document.head.appendChild(script);
  });
}

export function PayButton({
  clientKey,
  customerKey,
  orderId,
  amount,
  orderName,
  customerName,
  customerEmail,
}: {
  clientKey: string;
  customerKey: string;
  orderId: string;
  amount: number;
  orderName: string;
  customerName?: string;
  customerEmail?: string;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function openCheckout() {
    if (!clientKey.startsWith("test_")) {
      setError("테스트 클라이언트 키만 사용할 수 있습니다. 실결제 키는 열지 않습니다.");
      return;
    }
    setPending(true);
    setError("");
    try {
      await loadToss();
      const toss = window.TossPayments?.(clientKey);
      if (!toss) throw new Error("결제창을 불러오지 못했습니다.");
      await toss.payment({ customerKey }).requestPayment({
        method: "CARD",
        amount: { currency: "KRW", value: amount },
        orderId,
        orderName: orderName.slice(0, 100),
        successUrl: `${window.location.origin}/payments/success`,
        failUrl: `${window.location.origin}/payments/fail`,
        customerName,
        customerEmail,
      });
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "결제창을 열지 못했습니다.";
      if (!message.includes("취소")) setError(message);
      setPending(false);
    }
  }

  return (
    <div className="toss-checkout">
      {error ? <p className="error">{error}</p> : null}
      <button className="btn-sm toss-pay-btn" type="button" disabled={pending} onClick={() => void openCheckout()}>
        {pending ? "결제창 여는 중..." : "토스 테스트 결제"}
      </button>
    </div>
  );
}

export type { TossWidgets };
export { loadToss };
