import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { WishketCustomerSupport } from "@/components/support/wishket-customer-support";
import { readWishketMarkup } from "@/lib/wishket-markup";

export const metadata: Metadata = {
  title: "고객센터 · WorkBridge",
  description: "WorkBridge 고객센터 안내입니다.",
};

export default async function CustomerSupportDetailPage({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;
  if (!slug.length || slug.some((part) => !/^\d+$/.test(part))) notFound();

  let html = "";
  try {
    html = readWishketMarkup(`cs-${slug.join("-")}`);
  } catch {
    notFound();
  }

  return (
    <>
      <Header />
      <WishketCustomerSupport html={html} />
      <Footer />
    </>
  );
}
