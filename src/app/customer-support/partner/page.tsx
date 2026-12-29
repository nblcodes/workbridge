import type { Metadata } from "next";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { WishketCustomerSupport } from "@/components/support/wishket-customer-support";
import { readWishketMarkup } from "@/lib/wishket-markup";

export const metadata: Metadata = {
  title: "파트너스 고객센터 · WorkBridge",
  description: "프로젝트 지원과 진행에 필요한 파트너스 고객센터 안내입니다.",
};

export default function PartnerSupportPage() {
  return (
    <>
      <Header />
      <WishketCustomerSupport html={readWishketMarkup("cs-partner")} />
      <Footer />
    </>
  );
}
