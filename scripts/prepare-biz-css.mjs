import fs from "node:fs";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import { createWriteStream } from "node:fs";
import postcss from "postcss";

const root = path.resolve("P:/projects/workbridge");
const tmpDir = path.join(root, ".tmp-wishket/biz");
const publicDir = path.join(root, "public/wishket");
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

async function download(url, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  if (fs.existsSync(dest) && fs.statSync(dest).size > 0) return;
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  await pipeline(res.body, createWriteStream(dest));
}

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

function hoistScopedMedia(css) {
  const root = postcss.parse(css);
  const medias = [];
  root.walkAtRules("media", (rule) => {
    if (rule.parent?.type === "atrule" && rule.parent.name === "media") return;
    let parent = rule.parent;
    let inScope = false;
    while (parent) {
      if (parent.type === "atrule" && parent.name === "scope") inScope = true;
      parent = parent.parent;
    }
    if (!inScope) return;
    medias.push(rule.clone());
    rule.remove();
  });
  const scope = root.nodes.find((node) => node.type === "atrule" && node.name === "scope");
  if (scope && medias.length) {
    const layer = postcss.atRule({ name: "layer", params: "utilities" });
    // Two stylesheets are merged, so restore breakpoint order: max-* (desc), then min-* (asc).
    const rank = ({ params }) => {
      const width = Number(params.match(/min-width:\s*([\d.]+)px/)?.[1] ?? NaN);
      if (Number.isNaN(width)) return [0, 0];
      return /^not\b/.test(params) ? [1, -width] : [2, width];
    };
    medias.sort((a, b) => {
      const [groupA, widthA] = rank(a);
      const [groupB, widthB] = rank(b);
      return groupA - groupB || widthA - widthB;
    });
    for (const media of medias) layer.append(media);
    scope.append(layer);
  }
  return root.toString();
}

async function rewriteCssAssets(css, origin) {
  const urls = new Set();
  for (const match of css.matchAll(/url\((['"]?)([^'")]+)\1\)/g)) {
    urls.add(match[2]);
  }
  for (const raw of urls) {
    if (!raw || raw.startsWith("data:")) continue;
    let abs = raw;
    if (raw.startsWith("//")) abs = `https:${raw}`;
    else if (raw.startsWith("/")) abs = `${origin}${raw}`;
    else if (!raw.startsWith("http")) continue;
    if (!/\.(svg|png|jpe?g|gif|webp|woff2?)(\?|$)/i.test(abs)) continue;
    const parsed = new URL(abs);
    const rel = parsed.pathname.replace(/^\//, "");
    const dest = path.join(publicDir, "biz", rel);
    try {
      await download(abs.split("?")[0], dest);
      css = css.replaceAll(raw, `/wishket/biz/${rel}`);
    } catch (error) {
      console.error("css asset fail", abs, error.message);
    }
  }
  return css;
}

const fonts = `@font-face{font-family:Pretendard;font-style:normal;font-weight:300;src:url("/wishket/fonts/Pretendard/Pretendard-Light.subset.woff2") format("woff2");font-display:swap}
@font-face{font-family:Pretendard;font-style:normal;font-weight:400;src:url("/wishket/fonts/Pretendard/Pretendard-Regular.subset.woff2") format("woff2");font-display:swap}
@font-face{font-family:Pretendard;font-style:normal;font-weight:500;src:url("/wishket/fonts/Pretendard/Pretendard-Medium.subset.woff2") format("woff2");font-display:swap}
@font-face{font-family:Pretendard;font-style:normal;font-weight:700;src:url("/wishket/fonts/Pretendard/Pretendard-Bold.subset.woff2") format("woff2");font-display:swap}
`;

const extras = `
@media (min-width:960px){
  body:has(.wb-biz) .wk-root header.header .header-nav,
  body:has(.wb-biz) .wk-root header.header .header-nav.sticky{position:relative!important;top:auto!important}
}
@media not all and (min-width:960px){
  body:has(.wb-biz) .wk-root header.header{min-height:65px}
  body:has(.wb-biz) .wk-root header.header .header-nav{position:fixed!important;top:0;left:0;right:0;width:100%;z-index:50;background:#fff}
}
.wb-biz{background:#fff;color:#212121;font-family:Pretendard,sans-serif}
.wb-biz img{max-width:100%;height:auto}
.wb-biz a{text-decoration:none}
.wb-biz .hidden{display:none}
.wb-biz .block{display:block}
.wb-biz .flex{display:flex}
.wb-biz .inline-flex{display:inline-flex}
.wb-biz .wb-biz-faq-answer{display:none;padding-top:12px;white-space:pre-line}
.wb-biz .wb-biz-faq-item.is-open .wb-biz-faq-answer{display:block}
.wb-biz .wb-biz-faq-item.is-open svg{transform:rotate(180deg)}
.wb-biz .translate-y-10{transform:none!important}
.wb-biz .opacity-0{opacity:1!important}
@media (min-width:720px){
  .wb-biz .tablet\\:hidden{display:none!important}
  .wb-biz .tablet\\:block{display:block!important}
  .wb-biz .tablet\\:flex{display:flex!important}
  .wb-biz .tablet\\:inline{display:inline!important}
  .wb-biz .tablet\\:inline-flex{display:inline-flex!important}
  .wb-biz .tablet\\:grid{display:grid!important}
  .wb-biz .hidden.tablet\\:block{display:block!important}
  .wb-biz .hidden.tablet\\:flex{display:flex!important}
  .wb-biz .block.tablet\\:hidden{display:none!important}
  .wb-biz .flex.tablet\\:hidden{display:none!important}
}
@media (min-width:960px){
  .wb-biz .desktop\\:hidden{display:none!important}
  .wb-biz .desktop\\:block{display:block!important}
  .wb-biz .desktop\\:flex{display:flex!important}
  .wb-biz .desktop\\:grid{display:grid!important}
  .wb-biz .hidden.desktop\\:block{display:block!important}
  .wb-biz .hidden.desktop\\:flex{display:flex!important}
  .wb-biz .hidden.desktop\\:grid{display:grid!important}
  .wb-biz .tablet\\:block.desktop\\:hidden{display:none!important}
  .wb-biz .tablet\\:flex.desktop\\:hidden{display:none!important}
  .wb-biz .block.desktop\\:hidden{display:none!important}
  .wb-biz .flex.desktop\\:hidden{display:none!important}
  .wb-biz .tablet\\:hidden.desktop\\:block{display:block!important}
  .wb-biz .tablet\\:hidden.desktop\\:flex{display:flex!important}
  .wb-biz .block.tablet\\:hidden.desktop\\:block{display:block!important}
  .wb-biz .flex.tablet\\:hidden.desktop\\:flex{display:flex!important}
}
@media not all and (min-width:720px){
  .wb-biz .tablet\\:block,.wb-biz .tablet\\:flex,.wb-biz .tablet\\:grid{display:none}
  .wb-biz .max-tablet\\:hidden{display:none}
}
@media not all and (min-width:960px){
  .wb-biz .desktop\\:block,.wb-biz .desktop\\:flex{display:none}
  .wb-biz .max-desktop\\:hidden{display:none}
}
`;

await download(
  "https://project.wishket.com/_next/static/chunks/06jtc0lkbs-mq.css",
  path.join(tmpDir, "css/enterprise.css"),
);
await download(
  "https://solution.wishket.com/_next/static/chunks/1pgmr2phopp0x.css",
  path.join(tmpDir, "css/packages.css"),
);

let enterpriseCss = fs.readFileSync(path.join(tmpDir, "css/enterprise.css"), "utf8");
let packagesCss = fs.readFileSync(path.join(tmpDir, "css/packages.css"), "utf8");
enterpriseCss = await rewriteCssAssets(enterpriseCss, "https://project.wishket.com");
packagesCss = await rewriteCssAssets(packagesCss, "https://solution.wishket.com");

const extracted = extractProperties(`${enterpriseCss}\n${packagesCss}`);
const scoped = hoistScopedMedia(`@scope (.wb-biz) {
${rewrite(extracted.rest)}
}`);
const out = `${fonts}
${extracted.properties.join("")}
${scoped}
${extras}
`;

fs.writeFileSync(path.join(root, "src/styles/wishket-biz.css"), out);
fs.writeFileSync(path.join(root, "public/wishket-biz.css"), out);
console.log("wrote wishket-biz.css", out.length);
