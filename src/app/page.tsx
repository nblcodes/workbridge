import { WishketHome } from "@/components/landing/wishket-home";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { readWishketMarkup } from "@/lib/wishket-markup";

export default function Home() {
  return (
    <div className="wk-root landing">
      <Header embedded />
      <WishketHome html={readWishketMarkup("gaia")} />
      <Footer embedded />
    </div>
  );
}
