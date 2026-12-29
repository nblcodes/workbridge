import type { Metadata } from "next";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { WishketTrust } from "@/components/trust/wishket-trust";
import { readWishketMarkup } from "@/lib/wishket-markup";
import "./trust-responsive.css";

export const metadata: Metadata = {
  title: "신뢰와 안전 · WorkBridge",
  description: "프로젝트의 시작부터 끝까지 WorkBridge가 함께합니다. 대금보호, 안심계약, 분쟁 중재까지 안전한 외주 진행을 안내합니다.",
};

export default function TrustSafetyPage() {
  return (
    <>
      <Header />
      <WishketTrust html={readWishketMarkup("trust-safety")} />
      <Footer />
    </>
  );
}
