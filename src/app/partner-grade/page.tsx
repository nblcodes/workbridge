import type { Metadata } from "next";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { WishketSupport } from "@/components/support/wishket-support";
import { readWishketMarkup } from "@/lib/wishket-markup";

export const metadata: Metadata = {
  title: "파트너 등급 · WorkBridge",
  description: "WorkBridge 파트너 등급을 소개합니다. PRIME·PRO·BOOST 등급과 혜택, 선정 기준을 안내합니다.",
};

export default function PartnerGradePage() {
  return (
    <>
      <Header />
      <WishketSupport html={readWishketMarkup("partner-grade")} page="grade" />
      <Footer />
    </>
  );
}
