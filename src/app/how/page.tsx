import type { Metadata } from "next";
import { WishketHow } from "@/components/how/wishket-how";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { readWishketMarkup } from "@/lib/wishket-markup";

export const metadata: Metadata = {
  title: "이용방법 · WorkBridge",
  description: "WorkBridge 이용방법에 대해 자세히 알아보세요. 클라이언트와 파트너스 진행 흐름을 안내합니다.",
};

export default async function HowPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string | string[] }>;
}) {
  const role = (await searchParams).role;
  const initialRole = role === "partner" ? "partner" : "client";

  return (
    <>
      <Header />
      <WishketHow
        clientHtml={readWishketMarkup("how-client")}
        partnerHtml={readWishketMarkup("how-partner")}
        initialRole={initialRole}
      />
      <Footer />
    </>
  );
}
