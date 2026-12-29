import fs from "node:fs";
import path from "node:path";
import { createWriteStream } from "node:fs";
import { pipeline } from "node:stream/promises";
import postcss from "postcss";

const root = path.resolve("P:/projects/workbridge");
const publicDir = path.join(root, "public/wishket");
const tmpDir = path.join(root, ".tmp-wishket");
const cssOut = path.join(root, "src/styles/wishket-landing.css");

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

function ensureDir(filePath) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
}

async function download(url, dest) {
  if (fs.existsSync(dest) && fs.statSync(dest).size > 0) return "skip";
  ensureDir(dest);
  const res = await fetch(url, { headers: { "User-Agent": UA, Referer: "https://www.wishket.com/" } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  await pipeline(res.body, createWriteStream(dest));
  return "ok";
}

function localStaticPath(urlPath) {
  const clean = urlPath.split("?")[0];
  return path.join(publicDir, clean.replace(/^\//, ""));
}

function collectAssetUrls() {
  const urls = new Set();
  const htmlBits = [
    fs.readFileSync(path.join(tmpDir, "header.html"), "utf8"),
    fs.readFileSync(path.join(tmpDir, "gaia.html"), "utf8"),
    fs.readFileSync(path.join(tmpDir, "footer.html"), "utf8"),
  ].join("\n");

  for (const m of htmlBits.matchAll(/(?:src|srcset)="([^"]+)"/g)) {
    for (const part of m[1].split(",")) {
      const url = part.trim().split(/\s+/)[0];
      if (url) urls.add(url);
    }
  }

  for (const cssFile of ["general.css", "component.css", "acquisition.css"]) {
    const css = fs.readFileSync(path.join(tmpDir, "css", cssFile), "utf8");
    for (const m of css.matchAll(/url\((['"]?)([^'")]+)\1\)/g)) {
      urls.add(m[2]);
    }
  }

  urls.add("/static/img/acquisition/background.png?20250620");
  urls.add("/static/img/acquisition/background@2x.png?20250620");
  urls.add("/static/img/acquisition/background@3x.png?20250620");
  urls.add("/static/fonts/NotoSansKR-Bold.woff2");
  urls.add("/static/fonts/NotoSansKR-Medium.woff2");
  urls.add("/static/fonts/NotoSansKR-Regular.woff2");
  urls.add("/static/fonts/NotoSansKR-Light.woff2");
  urls.add("/static/renewal/img/global/wishket_logo.svg");
  return [...urls];
}

function shouldDownload(url) {
  if (url.startsWith("https://cdn.wishket.com/portfolio/")) return true;
  if (!url.startsWith("/static/")) return false;
  if (url.includes("/js/") || url.endsWith(".js") || url.includes(".js?")) return false;
  if (url.endsWith(".css") || url.includes(".css?")) return false;
  return /\.(svg|png|jpe?g|gif|webp|woff2?|otf|ico)(\?|$)/i.test(url);
}

function rewriteAssetUrl(url) {
  if (url.startsWith("https://cdn.wishket.com/portfolio/thumbnail/")) {
    const name = decodeURIComponent(url.split("/").pop() || "thumb.jpeg");
    const safe = name.replace(/[^\w.\-]+/g, "_");
    return `/wishket/portfolio/${safe}`;
  }
  if (url.startsWith("/static/")) {
    return `/wishket${url.split("?")[0]}`;
  }
  return url;
}

function resolveCssUrl(raw, baseDir) {
  if (!raw || raw.startsWith("data:") || raw.startsWith("http") || raw.startsWith("/")) {
    return rewriteAssetUrl(raw);
  }
  const resolved = path.posix.normalize(path.posix.join(baseDir, raw.split("?")[0]));
  return rewriteAssetUrl(resolved.startsWith("/") ? resolved : `/${resolved}`);
}

function rewriteCssUrls(css, baseDir) {
  return css.replace(/url\((['"]?)([^'")]+)\1\)/g, (full, quote, raw) => {
    const next = resolveCssUrl(raw, baseDir);
    return `url(${quote}${next}${quote})`;
  });
}

const prefixPlugin = {
  postcssPlugin: "prefix-wk-root",
  Rule(rule) {
    if (rule.parent?.type === "atrule" && /keyframes$/i.test(rule.parent.name)) return;
    rule.selectors = rule.selectors.map((selector) => {
      const sel = selector.trim();
      if (!sel) return sel;
      if (sel === ":root" || sel === "html" || sel === "body") return ".wk-root";
      if (sel.startsWith("html ")) return `.wk-root ${sel.slice(5)}`;
      if (sel.startsWith("body.landing")) return `.wk-root.landing${sel.slice("body.landing".length)}`;
      if (sel.startsWith("body ")) return `.wk-root ${sel.slice(5)}`;
      if (sel.startsWith(".landing")) return `.wk-root${sel}`;
      return `.wk-root ${sel}`;
    });
  },
};

async function buildCss() {
  const files = [
    ["general.css", "/static/css/general/"],
    ["component.css", "/static/renewal/thirdparty/wishket-component/css/"],
    ["acquisition.css", "/static/css/acquisition/"],
  ];
  const combined = files
    .map(([file, baseDir]) => rewriteCssUrls(fs.readFileSync(path.join(tmpDir, "css", file), "utf8"), baseDir))
    .join("\n");
  const result = await postcss([prefixPlugin]).process(combined, { from: undefined });
  const extras = `
.wk-root { font-family: NotoSansKR, sans-serif; color: #212121; letter-spacing: normal; }
.wk-root.landing { min-height: 100%; height: auto; background: #f5f5f5; }
.wk-root:not(.landing) { height: auto; min-height: 0; background: transparent; }
.wk-root.landing, .wk-root .gaia { background: #fff; }
.wk-root.landing { background: #f5f5f5; }
.wk-root, .wk-root * { letter-spacing: normal; }
.wk-root img { max-width: none; display: revert; }
.wk-root a { color: #212121; }
.wk-root button, .wk-root input, .wk-root textarea { font-family: inherit; }
.wk-root .container { width: 1080px; max-width: none; margin: 0 auto; }
.wk-root.landing .introduction .introduction-guide { margin-right: 16px; }
.wk-root.landing .introduction .introduction-guide .title-wrapper { width: 600px; }
.wk-root header.header .nav-logo-wrapper,
.wk-root .nav-logo-wrapper {
  text-indent: 0 !important;
  width: auto !important;
  min-width: 118px;
}
.wk-root header.header .nav-logo,
.wk-root .nav-logo {
  background-image: none !important;
  width: auto !important;
  height: 24px !important;
  display: flex;
  align-items: center;
  font-family: NotoSansKR, sans-serif;
  font-weight: 700;
  font-size: 20px;
  letter-spacing: -0.07em;
  color: #212121;
  line-height: 24px;
  text-indent: 0 !important;
}
.wk-root .client-logo-carousel .wk-logo-track {
  display: flex;
  width: max-content;
  animation: wk-logo-scroll 45s linear infinite;
}
@keyframes wk-logo-scroll {
  from { transform: translateX(0); }
  to { transform: translateX(-50%); }
}
.wk-chat-fab {
  position: fixed; right: 24px; bottom: 24px; z-index: 80;
  width: 56px; height: 56px; border: 0; border-radius: 50%;
  background: #3ba3c7; color: #fff; box-shadow: 0 8px 20px rgba(59,163,199,.35);
  display: grid; place-items: center; cursor: pointer;
}
.wk-chat-fab.is-up { bottom: 96px; }
.wk-root .right-nav .header-user-menu { display: flex; align-items: center; gap: 16px; height: 65px; }
.wk-root .right-nav .header-user-menu a,
.wk-root .right-nav .header-user-menu button {
  font-size: 14px; color: #212121; background: none; border: 0; padding: 0; cursor: pointer;
}
`;
  const cssText = `${result.css}\n${extras}`;
  fs.mkdirSync(path.dirname(cssOut), { recursive: true });
  fs.writeFileSync(cssOut, cssText);
  fs.writeFileSync(path.join(root, "public/wishket-landing.css"), cssText);
}

function mapHref(href) {
  if (!href) return href;
  if (href.startsWith("https://auth.wishket.com/login")) return "/login";
  if (href.startsWith("https://auth.wishket.com/signup")) return "/signup";
  if (href.startsWith("https://auth.wishket.com/terms")) return "/how";
  if (href.startsWith("mailto:") || href.startsWith("tel:")) return href;
  if (href.startsWith("http")) return href;
  if (href === "/" || href.startsWith("/#")) return href;
  if (href.startsWith("/project/add") || href.startsWith("/project/create")) return "/projects/new";
  if (href.startsWith("/project/similar-case-search")) {
    const q = href.split("search_keyword=")[1];
    return q ? `/ai-estimate?prompt=${q}` : "/ai-estimate";
  }
  if (href.startsWith("/project")) return "/projects";
  if (href.startsWith("/partners/wishket-portfolio")) return "/partners";
  if (href.startsWith("/partners")) return "/partners";
  if (href.includes("trust-safety")) return "/trust-safety";
  if (href.includes("partner/use-guide")) return "/how?role=partner";
  if (href.includes("use-guide") || href.includes("company-intro")) return "/how";
  if (href.includes("customer-support/partner") && !href.includes("grade")) return "/customer-support/partner";
  if (href.includes("customer-support")) return "/customer-support/client";
  if (href.includes("/price")) return "/pricing";
  if (href.startsWith("/enterprise")) return "/enterprise";
  if (href.includes("wishket-packages")) return "/solution";
  if (href.startsWith("/store")) return "/store";
  if (href.startsWith("/magazine") || href.startsWith("/news") || href.startsWith("/postscript") || href.startsWith("/unity")) return "/how";
  return href;
}

function processHtml(html) {
  let out = html;
  out = out.replace(/\s(?:onclick|data-cursor-ref)="[^"]*"/g, "");
  out = out.replace(/(src|srcset)="([^"]+)"/g, (_, attr, value) => {
    const next = value
      .split(",")
      .map((part) => {
        const bits = part.trim().split(/\s+/);
        bits[0] = rewriteAssetUrl(bits[0]);
        return bits.join(" ");
      })
      .join(", ");
    return `${attr}="${next}"`;
  });
  out = out.replace(/href="([^"]+)"/g, (_, href) => `href="${mapHref(href)}"`);
  out = out.replace(/https:\/\/cdn\.wishket\.com\/portfolio\/thumbnail\/[^"' ]+/g, (url) => rewriteAssetUrl(url));
  out = out.replaceAll("위시켓", "WorkBridge");
  out = out.replaceAll("Wishket", "WorkBridge");
  out = out.replaceAll("WorkBridge을", "WorkBridge를");
  out = out.replaceAll("WorkBridge은", "WorkBridge는");
  out = out.replaceAll("WorkBridge과", "WorkBridge와");
  out = out.replace(
    '<div class="nav-logo"></div>',
    '<div class="nav-logo">workbridge</div>',
  );
  out = out.replace(
    "국내 1위, 국내 최대 <br/>IT 전문가 매칭 플랫폼 <span style=\"color: #3ba3c7;\">WorkBridge</span>",
    "국내 1위, 국내 최대 IT 전문가<br/>매칭 플랫폼 <span style=\"color: #3ba3c7;\">WorkBridge</span>",
  );
  out = out.replace('dropdown-nav-container" style="top: 65px;"', 'dropdown-nav-container"');
  out = out.replace('href="https://www.wishket.com/"', 'href="/"');
  out = out.replaceAll("https://www.facebook.com/wishket", "#");
  out = out.replace(/https:\/\/blog\.wishket\.com\/[^"']*/g, "/how");
  out = out.replaceAll("https://blog.naver.com/wishket/", "#");
  out = out.replaceAll("02-6925-4849", "02-1234-5678");
  out = out.replaceAll("help@wishket.com", "help@workbridge.kr");
  out = out.replace("대표이사 : 박우범", "대표이사 : WorkBridge");
  out = out.replace(
    "서울특별시 강남구 테헤란로 211 한국고등교육재단빌딩 3층 ㈜WorkBridge",
    "서울특별시 강남구 테헤란로 123 ㈜WorkBridge",
  );
  out = out.replace("사업자등록번호 : 209-81-57303", "사업자등록번호 : 000-00-00000");
  out = out.replace("통신판매업신고 : 제2018-서울강남-02337 호", "통신판매업신고 : 제0000-서울강남-00000 호");
  out = out.replace("직업정보제공사업 신고번호 : J1200020180019", "직업정보제공사업 신고번호 : J0000000000000");
  out = out.replace("© 2013 WorkBridge Corp.", "© 2026 WorkBridge");
  out = out.replace(
    '<div class="service-name caption-1">WorkBridge</div>',
    '<div class="service-name caption-1">WorkBridge</div>',
  );
  return out;
}

async function main() {
  fs.mkdirSync(tmpDir, { recursive: true });
  const urls = collectAssetUrls().filter(shouldDownload);
  const portfolioMap = {};
  let ok = 0;
  let skip = 0;
  let fail = 0;
  for (const url of urls) {
    try {
      if (url.startsWith("https://cdn.wishket.com/portfolio/thumbnail/")) {
        const local = rewriteAssetUrl(url);
        const dest = path.join(root, "public", local.replace(/^\//, ""));
        const status = await download(url, dest);
        portfolioMap[url] = local;
        status === "skip" ? skip++ : ok++;
      } else {
        const dest = localStaticPath(url);
        const abs = url.startsWith("http") ? url : `https://www.wishket.com${url}`;
        const status = await download(abs, dest);
        status === "skip" ? skip++ : ok++;
      }
    } catch (error) {
      fail++;
      console.error("FAIL", url, error.message);
    }
  }

  await buildCss();

  const header = processHtml(fs.readFileSync(path.join(tmpDir, "header.html"), "utf8"));
  let gaia = processHtml(fs.readFileSync(path.join(tmpDir, "gaia.html"), "utf8"));
  if (gaia.startsWith('<div class="introduction">') && gaia.endsWith("</div>")) {
    gaia = gaia.slice(0, -6);
  }
  const footer = processHtml(fs.readFileSync(path.join(tmpDir, "footer.html"), "utf8"));

  const markupDir = path.join(root, "src/components/landing/wishket-markup");
  fs.mkdirSync(markupDir, { recursive: true });
  fs.writeFileSync(path.join(markupDir, "header.html"), header);
  fs.writeFileSync(path.join(markupDir, "gaia.html"), gaia);
  fs.writeFileSync(path.join(markupDir, "footer.html"), footer);
  fs.writeFileSync(path.join(tmpDir, "portfolio-map.json"), JSON.stringify(portfolioMap, null, 2));

  console.log({ urls: urls.length, ok, skip, fail, css: cssOut });
}

await main();
