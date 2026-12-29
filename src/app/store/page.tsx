import type { Metadata } from "next";
import { WishketStore } from "@/components/biz/wishket-store";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { readWishketMarkup } from "@/lib/wishket-markup";

const CATEGORIES = new Set([
  "hosting",
  "domain",
  "ssl",
  "IDE",
  "coworkingspace",
  "service_solution",
  "message_solution",
  "test_solution",
  "pg",
  "etc",
]);

export const metadata: Metadata = {
  title: "스토어 · WorkBridge",
  description: "클라이언트와 파트너의 프로젝트에 필요한 클라우드, 결제, 메시지, 보안 서비스를 안내합니다.",
};

export default async function StorePage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string | string[]; page?: string | string[] }>;
}) {
  const params = await searchParams;
  const raw = params.category;
  const category = typeof raw === "string" && CATEGORIES.has(raw) ? raw : "";
  const page = params.page === "2" ? "2" : "1";
  const markup = category ? `store-${category}` : page === "2" ? "store-page2" : "store";

  return (
    <>
      <Header />
      <WishketStore html={readWishketMarkup(markup)} />
      <Footer />
    </>
  );
}
