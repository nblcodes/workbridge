import type { Metadata } from "next";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { WishketSupport } from "@/components/support/wishket-support";
import { readWishketMarkup } from "@/lib/wishket-markup";

export const metadata: Metadata = {
  title: "이용요금 · WorkBridge",
  description: "프로젝트 등록과 지원은 무료입니다. 거래가 완료되면 합의 금액의 10%가 플랫폼 수수료로 차감됩니다.",
};

export default function PricingPage() {
  return (
    <>
      <Header />
      <WishketSupport html={readWishketMarkup("pricing")} page="price" />
      <Footer />
    </>
  );
}
