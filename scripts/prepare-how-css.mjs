import fs from "node:fs";
import path from "node:path";

const root = path.resolve("P:/projects/workbridge");
const css = fs.readFileSync(path.join(root, ".tmp-wishket/how/css/support.css"), "utf8");

function extractProperties(source) {
  const properties = [];
  const rest = source.replace(/@property[^{]+\{[^}]*\}/g, (match) => {
    properties.push(match);
    return "";
  });
  return { properties, rest };
}

function rewrite(source) {
  return source
    .replaceAll(":root,:host", ":scope")
    .replaceAll(":root,[data-theme=wishket]", ":scope,[data-theme=wishket]")
    .replaceAll("html,:host", ":scope")
    .replace(
      "html{scroll-behavior:smooth}body{font-smooth:never;font-family:Pretendard}",
      ":scope{font-family:Pretendard,sans-serif;color:#212121;background:#f5f6f8;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale}",
    );
}

const extracted = extractProperties(css);

const fonts = `@font-face{font-family:Pretendard;font-style:normal;font-weight:300;src:url("/wishket/fonts/Pretendard/Pretendard-Light.subset.woff2") format("woff2");font-display:swap}
@font-face{font-family:Pretendard;font-style:normal;font-weight:400;src:url("/wishket/fonts/Pretendard/Pretendard-Regular.subset.woff2") format("woff2");font-display:swap}
@font-face{font-family:Pretendard;font-style:normal;font-weight:500;src:url("/wishket/fonts/Pretendard/Pretendard-Medium.subset.woff2") format("woff2");font-display:swap}
@font-face{font-family:Pretendard;font-style:normal;font-weight:700;src:url("/wishket/fonts/Pretendard/Pretendard-Bold.subset.woff2") format("woff2");font-display:swap}
`;

const extras = `
@media (min-width:960px){
  body:has(.wb-how) .wk-root header.header .header-nav,
  body:has(.wb-how) .wk-root header.header .header-nav.sticky{position:relative!important;top:auto!important}
}
@media not all and (min-width:960px){
  body:has(.wb-how) .wk-root header.header{min-height:65px}
  body:has(.wb-how) .wk-root header.header .header-nav{position:fixed!important;top:0;left:0;right:0;width:100%;z-index:50;background:#fff}
}
.wb-how{background:#f5f6f8;color:#212121;font-family:Pretendard,sans-serif}
.wb-how img{max-width:100%;height:auto}
.wb-how a{text-decoration:none}
.wb-how .hidden{display:none}
.wb-how .block{display:block}
.wb-how .flex{display:flex}
.wb-how .wb-how-faq-answer{display:none;white-space:pre-line}
.wb-how .wb-how-faq-item.is-open .wb-how-faq-answer{display:block}
.wb-how .wb-how-faq-item.is-open .wb-how-faq-arrow{transform:rotate(180deg)}
.wb-how .wb-how-faq-arrow{transition:transform .2s ease}
.wb-how [data-testid="design-system-textTab--container"]{z-index:30;background:#fff}
.wb-how .wb-how-tab-placeholder{display:none;width:100%}
.wb-how .wb-how-tab-placeholder.is-active{display:block}
.wb-how [data-testid="design-system-textTab--container"].wb-how-tab-stuck{position:fixed!important;z-index:30;background:#fff}
.wb-how #sticky-tab-desktop-background.wb-how-sticky-bg-on{display:block!important;position:fixed;left:0;right:0;width:100%;background:#fff;border-bottom:1px solid #e0e0e0;z-index:25}
@media (min-width:960px){
  .wb-how [data-testid="design-system-textTab--container"]{top:0}
}
@media not all and (min-width:960px){
  .wb-how [data-testid="design-system-textTab--container"]{top:65px}
}
.wb-how-panel[hidden]{display:none !important}
.wb-how .wb-how-mobile-menu{display:flex;flex-direction:column;margin-top:8px;border:1px solid #e0e0e0;border-radius:12px;background:#fff;overflow:hidden}
.wb-how .wb-how-mobile-menu[hidden]{display:none !important}
.wb-how .wb-how-mobile-menu button{width:100%;padding:12px 16px;border:0;background:#fff;text-align:left;font:inherit;color:#212121;cursor:pointer}
.wb-how .wb-how-mobile-menu button+button{border-top:1px solid #f0f0f0}
@media (min-width:960px){
  .wb-how .desktop\\:hidden{display:none}
  .wb-how .desktop\\:block{display:block}
  .wb-how .desktop\\:flex{display:flex}
  .wb-how .hidden.desktop\\:block{display:block}
  .wb-how .hidden.desktop\\:flex{display:flex}
}
@media not all and (min-width:960px){
  .wb-how .desktop\\:block,.wb-how .desktop\\:flex{display:none}
  .wb-how .max-desktop\\:hidden{display:none}
}
.wb-how .text-title-icon{color:#3ba3c7}
.wb-how [data-testid="qna-description-container"][data-open="true"]{grid-template-rows:1fr}
.wb-how [data-testid="boost-qna-item"] svg{transition:transform .2s ease}
.wb-how [data-testid="boost-qna-item"].wb-qna-open svg{transform:rotate(180deg)}
.wb-how .align-center{align-items:center}
`;

const out = `${fonts}
${extracted.properties.join("")}
@scope (.wb-how) {
${rewrite(extracted.rest)}
}
${extras}
`;

fs.writeFileSync(path.join(root, "src/styles/wishket-how.css"), out);
fs.writeFileSync(path.join(root, "public/wishket-how.css"), out);
console.log("wrote wishket-how.css", out.length);
