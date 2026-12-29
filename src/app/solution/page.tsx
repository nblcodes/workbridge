import type { Metadata } from "next";
import { WishketSolution } from "@/components/biz/wishket-solution";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { paginateSolutionMarkup } from "@/lib/solution-pagination";
import { readOptionalWishketMarkup, readWishketMarkup } from "@/lib/wishket-markup";

const CATEGORIES = new Set([
  "brokerage_platform",
  "it_service",
  "internal_biz",
  "ai_ml",
  "commerce",
  "website",
  "marketing",
]);

export const metadata: Metadata = {
  title: "솔루션 마켓 · WorkBridge",
  description: "검증된 솔루션을 합리적인 가격에 도입하세요. 중개 플랫폼, 업무시스템, AI, 커머스 패키지를 안내합니다.",
};

export default async function SolutionPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string | string[]; page?: string | string[] }>;
}) {
  const params = await searchParams;
  const raw = params.category;
  const category = typeof raw === "string" && CATEGORIES.has(raw) ? raw : "brokerage_platform";
  const page = Math.max(1, Number.parseInt(typeof params.page === "string" ? params.page : "1", 10) || 1);
  const catalogHtml = readWishketMarkup(`solution-${category}`);
  const extraHtml = readOptionalWishketMarkup(`solution-${category}-more`);

  return (
    <>
      <Header />
      <WishketSolution
        html={paginateSolutionMarkup(catalogHtml, extraHtml, page)}
        catalogHtml={catalogHtml}
        extraHtml={extraHtml}
        category={category}
        page={page}
      />
      <Footer />
    </>
  );
}
