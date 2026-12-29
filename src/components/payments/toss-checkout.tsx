"use client";

import { useEffect, useRef, useState } from "react";
import { loadToss, PayButton, type TossWidgets } from "@/components/payments/pay-button";

export function TossCheckout({
  mode,
  clientKey,
  customerKey,
  orderId,
  amount,
  orderName,
  customerName,
  customerEmail,
}: {
  mode: "widget" | "window";
  clientKey: string;
  customerKey: string;
  orderId: string;
  amount: number;
  orderName: string;
  customerName?: string;
  customerEmail?: string;
}) {
  if (mode === "window") {
    return (
      <PayButton
        clientKey={clientKey}
        customerKey={customerKey}
        orderId={orderId}
        amount={amount}
        orderName={orderName}
        customerName={customerName}
        customerEmail={customerEmail}
      />
    );
  }

  return (
    <WidgetCheckout
      clientKey={clientKey}
      customerKey={customerKey}
      orderId={orderId}
      amount={amount}
      orderName={orderName}
      customerName={customerName}
      customerEmail={customerEmail}
    />
  );
}

function WidgetCheckout({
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
  const widgetsRef = useRef<TossWidgets | null>(null);
  const [ready, setReady] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    let paymentMethodWidget: { destroy: () => Promise<void> } | null = null;
    let agreementWidget: { destroy: () => Promise<void> } | null = null;

    async function renderWidget() {
      if (!clientKey.startsWith("test_")) {
        setError("테스트 클라이언트 키만 사용할 수 있습니다. 실결제 키는 열지 않습니다.");
        return;
      }
      try {
        await loadToss();
        if (cancelled) return;
        const toss = window.TossPayments?.(clientKey);
        if (!toss) throw new Error("결제 UI를 불러오지 못했습니다.");
        const widgets = toss.widgets({ customerKey });
        widgetsRef.current = widgets;
        await widgets.setAmount({ currency: "KRW", value: amount });
        paymentMethodWidget = await widgets.renderPaymentMethods({
          selector: "#payment-method",
          variantKey: "DEFAULT",
        });
        agreementWidget = await widgets.renderAgreement({
          selector: "#agreement",
          variantKey: "AGREEMENT",
        });
        if (!cancelled) setReady(true);
      } catch (caught) {
        if (!cancelled) {
          setError(caught instanceof Error ? caught.message : "결제 UI를 불러오지 못했습니다.");
        }
      }
    }

    void renderWidget();
    return () => {
      cancelled = true;
      widgetsRef.current = null;
      void paymentMethodWidget?.destroy();
      void agreementWidget?.destroy();
    };
  }, [amount, clientKey, customerKey]);

  async function requestPayment() {
    const widgets = widgetsRef.current;
    if (!widgets) return;
    setPending(true);
    setError("");
    try {
      await widgets.requestPayment({
        orderId,
        orderName: orderName.slice(0, 100),
        successUrl: `${window.location.origin}/payments/success`,
        failUrl: `${window.location.origin}/payments/fail`,
        customerName,
        customerEmail,
      });
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "결제를 요청하지 못했습니다.";
      if (!message.includes("취소")) setError(message);
      setPending(false);
    }
  }

  return (
    <div className="toss-checkout">
      {error ? <p className="error">{error}</p> : null}
      <div id="payment-method" />
      <div id="agreement" />
      <button className="btn-sm toss-pay-btn" type="button" disabled={!ready || pending} onClick={() => void requestPayment()}>
        {pending ? "결제 요청 중..." : "결제하기"}
      </button>
    </div>
  );
}
