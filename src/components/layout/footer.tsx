import { readWishketMarkup } from "@/lib/wishket-markup";

function unwrapFooter(html: string) {
  const open = html.match(/^<footer\b[^>]*>/);
  if (!open || !html.endsWith("</footer>")) return html;
  return html.slice(open[0].length, html.length - "</footer>".length);
}

export function Footer({ embedded = false }: { embedded?: boolean }) {
  const html = unwrapFooter(readWishketMarkup("footer"));
  const footer = <footer className="footer" dangerouslySetInnerHTML={{ __html: html }} />;
  if (embedded) return footer;
  return <div className="wk-root">{footer}</div>;
}
