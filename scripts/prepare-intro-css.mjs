import fs from "node:fs";
import path from "node:path";

const root = path.resolve("P:/projects/workbridge");
const css1 = fs.readFileSync(path.join(root, ".tmp-wishket/intro/css/1.css"), "utf8");
const css2 = fs.readFileSync(path.join(root, ".tmp-wishket/intro/css/2.css"), "utf8");

function extractProperties(css) {
  const properties = [];
  const rest = css.replace(/@property[^{]+\{[^}]*\}/g, (match) => {
    properties.push(match);
    return "";
  });
  return { properties, rest };
}

function rewrite(css) {
  return css
    .replaceAll(":root,:host", ":scope")
    .replaceAll(":root,[data-theme=wishket]", ":scope,[data-theme=wishket]")
    .replaceAll("html,:host", ":scope")
    .replace(
      "html{scroll-behavior:smooth}body{font-smooth:never;font-family:Pretendard}",
      ":scope{font-family:Pretendard,sans-serif;color:#212121;background:#fff;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale}",
    )
    .replaceAll(":root{--swiper-theme-color:#007aff}", ":scope{--swiper-theme-color:#007aff}")
    .replaceAll(":root{--swiper-navigation-size:44px}", ":scope{--swiper-navigation-size:44px}");
}

const one = extractProperties(css1);
const two = extractProperties(css2);

const fonts = `@import url("https://fonts.googleapis.com/css2?family=Great+Vibes&display=swap");
@font-face{font-family:Pretendard;font-style:normal;font-weight:300;src:url("/wishket/fonts/Pretendard/Pretendard-Light.subset.woff2") format("woff2");font-display:swap}
@font-face{font-family:Pretendard;font-style:normal;font-weight:400;src:url("/wishket/fonts/Pretendard/Pretendard-Regular.subset.woff2") format("woff2");font-display:swap}
@font-face{font-family:Pretendard;font-style:normal;font-weight:500;src:url("/wishket/fonts/Pretendard/Pretendard-Medium.subset.woff2") format("woff2");font-display:swap}
@font-face{font-family:Pretendard;font-style:normal;font-weight:700;src:url("/wishket/fonts/Pretendard/Pretendard-Bold.subset.woff2") format("woff2");font-display:swap}
`;

const extras = `
.wb-intro{background:#fff;color:#212121;font-family:Pretendard,sans-serif}
.wb-intro img{max-width:100%}
.wb-intro-wordmark{display:flex;align-items:center;justify-content:flex-start;width:100%;height:100%;color:#fff;font-family:"Great Vibes",cursive;font-size:78px;line-height:1;letter-spacing:0;text-shadow:0 2px 10px rgba(0,0,0,.28);white-space:nowrap}
.wb-intro-wordmark-mobile{font-size:48px;justify-content:center}
.wb-intro-logo{display:inline-flex;align-items:center;height:32px;color:#fff;font-family:Pretendard,sans-serif;font-size:22px;font-weight:700;letter-spacing:-0.07em;line-height:32px}
.wb-intro .swiper{overflow:hidden}
.wb-intro .intro-hero-track,.wb-intro .intro-history-track{display:flex;transition:transform .3s ease}
.wb-intro .intro-hero-slide{flex:0 0 100%;width:100%}
.wb-intro .intro-history-slide{flex:0 0 auto;margin-right:32px}
.wb-intro .intro-history-nav{opacity:1;visibility:visible}
`;

const out = `${fonts}
${[...one.properties, ...two.properties].join("")}
@scope (.wb-intro) {
${rewrite(one.rest)}
${rewrite(two.rest)}
}
${extras}
`;

fs.writeFileSync(path.join(root, "src/styles/wishket-intro.css"), out);
fs.writeFileSync(path.join(root, "public/wishket-intro.css"), out);
console.log("wrote wishket-intro.css", out.length);
