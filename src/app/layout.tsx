import type { Metadata } from "next";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { SiteChrome } from "@/components/layout/site-chrome";
import "./globals.css";

export const metadata: Metadata = {
  title: "대한민국 대표 IT 프로젝트 플랫폼 · WorkBridge",
  description: "의뢰인과 프리랜서를 안전하게 연결하는 외주 매칭 플랫폼 WorkBridge",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" data-scroll-behavior="smooth">
      <link rel="stylesheet" href="/wishket-landing.css" precedence="wishket" />
      <body>
        <SiteChrome header={<Header />} footer={<Footer />}>
          {children}
        </SiteChrome>
      </body>
    </html>
  );
}
