import { readWishketMarkup } from "@/lib/wishket-markup";

export function Footer({ embedded = false }: { embedded?: boolean }) {
  const html = readWishketMarkup("footer");
  const footer = <div dangerouslySetInnerHTML={{ __html: html }} />;
  if (embedded) return footer;
  return <div className="wk-root">{footer}</div>;
}
