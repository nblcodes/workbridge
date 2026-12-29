import type { Metadata } from "next";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { WishketCustomerSupport } from "@/components/support/wishket-customer-support";
import { readWishketMarkup } from "@/lib/wishket-markup";

export const metadata: Metadata = {
  title: "고객센터 검색 · WorkBridge",
  description: "WorkBridge 고객센터에서 궁금한 내용을 검색합니다.",
};

export default async function CustomerSupportSearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const raw = (await searchParams).q;
  const query = typeof raw === "string" ? raw : "";

  return (
    <>
      <Header />
      <WishketCustomerSupport html={readWishketMarkup("cs-search")} searchQuery={query} />
      <Footer />
    </>
  );
}
