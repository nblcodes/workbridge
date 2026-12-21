import type { Metadata } from "next";
import { WishketAbout } from "@/components/about/wishket-about";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";

export const metadata: Metadata = {
  title: "WorkBridge 소개",
  description: "세상이 일하는 방식을 변화시키는 사람들. IT 프로젝트를 의뢰하는 사람과 전문가를 연결하는 WorkBridge를 소개합니다.",
};

export default function AboutPage() {
  return (
    <>
      <Header />
      <WishketAbout />
      <Footer />
    </>
  );
}
