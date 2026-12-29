import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { WishketStore } from "@/components/biz/wishket-store";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { readWishketMarkup } from "@/lib/wishket-markup";

export const metadata: Metadata = {
  title: "스토어 상품 · WorkBridge",
  description: "WorkBridge 스토어 상품 상세 정보를 확인하세요.",
};

export default async function StoreDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();

  let html = "";
  try {
    html = readWishketMarkup(`store-${id}`);
  } catch {
    notFound();
  }

  return (
    <>
      <Header />
      <WishketStore html={html} />
      <Footer />
    </>
  );
}
