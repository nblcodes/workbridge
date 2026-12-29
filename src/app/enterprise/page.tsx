import type { Metadata } from "next";
import { WishketEnterprise } from "@/components/biz/wishket-enterprise";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { readWishketMarkup } from "@/lib/wishket-markup";

export const metadata: Metadata = {
  title: "엔터프라이즈 · WorkBridge",
  description: "개발사 선별부터 코드 감리까지, 중대형 IT 아웃소싱의 전 과정을 WorkBridge 엔터프라이즈가 함께합니다.",
};

export default function EnterprisePage() {
  return (
    <>
      <Header />
      <WishketEnterprise html={readWishketMarkup("enterprise")} />
      <Footer />
    </>
  );
}
