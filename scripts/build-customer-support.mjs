import fs from "node:fs";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import { createWriteStream } from "node:fs";
import postcss from "postcss";

const ROOT = "P:/projects/workbridge";
const TMP = path.join(ROOT, ".tmp-wishket/customer-support");
const OUT_DIR = path.join(ROOT, "src/components/landing/wishket-markup");
const ASSET_DIR = path.join(ROOT, "public/wishket");
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

async function download(url, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  if (fs.existsSync(dest) && fs.statSync(dest).size > 0) return;
  const res = await fetch(url, { headers: { "User-Agent": UA, Referer: "https://www.wishket.com/" } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  await pipeline(res.body, createWriteStream(dest));
}

async function fetchText(url) {
  const headers = { "User-Agent": UA, Referer: "https://www.wishket.com/" };
  let res = await fetch(url, { headers, redirect: "follow" });
  if (res.status === 404 && url.endsWith("/")) {
    res = await fetch(url.slice(0, -1), { headers, redirect: "follow" });
  } else if (res.status === 404 && !url.endsWith("/")) {
    res = await fetch(`${url}/`, { headers, redirect: "follow" });
  }
  if (!res.ok) {
    const error = new Error(`${res.status} ${url}`);
    error.status = res.status;
    throw error;
  }
  return res.text();
}

function extractGaia(html) {
  const start = html.indexOf('<div class="gaia">');
  const end = html.indexOf("<footer");
  if (start < 0 || end < 0) throw new Error("gaia bounds missing");
  return html.slice(start, end).trim();
}

function mapHref(href) {
  if (!href) return href;
  if (href.startsWith("https://auth.wishket.com/login")) return "/login";
  if (href.startsWith("https://auth.wishket.com/signup")) return "/signup";
  if (href.startsWith("mailto:") || href.startsWith("tel:")) return href;
  if (href.includes("partner/use-guide")) return "/how?role=partner";
  if (href.includes("client/use-guide") || href.includes("/use-guide")) return "/how";
  if (href.includes("partner/grade")) return "/partner-grade";
  if (href.includes("/price")) return "/pricing";
  if (href.includes("company-intro")) return "/about";
  if (href.includes("trust-safety")) return "/trust-safety";
  if (href.includes("/customer-support/search")) {
    const q = href.split("q=")[1] ?? "";
    return `/customer-support/search?q=${q}`;
  }
  if (href.includes("/customer-support/partner")) return "/customer-support/partner";
  if (href.includes("/customer-support/client")) return "/customer-support/client";
  const cs = href.match(/\/customer-support\/([^?#]+)/);
  if (cs) return `/customer-support/${cs[1].replace(/\/$/, "")}`;
  if (href.includes("project/create") || href.includes("project/add")) return "/projects/new";
  if (href.includes("/project")) return "/projects";
  if (href.includes("/partners")) return "/partners";
  if (href.startsWith("https://www.wishket.com") || href.startsWith("https://wishket.com")) return "/";
  if (href.startsWith("http://") || href.startsWith("https://")) return href;
  return href;
}

function rewriteHrefs(chunk) {
  chunk = chunk.replace(/onclick="location\.href='([^']+)'"/g, (_, href) => `data-href="${mapHref(href)}"`);
  chunk = chunk.replace(/onclick="location\.href=&quot;([^&]+)&quot;"/g, (_, href) => `data-href="${mapHref(href)}"`);
  return chunk.replace(/href="([^"]+)"/g, (_, href) => `href="${mapHref(href)}"`);
}

function rebrand(chunk) {
  return chunk
    .replaceAll("위시켓", "WorkBridge")
    .replaceAll("Wishket", "WorkBridge")
    .replaceAll("wishket.com", "workbridge.kr")
    .replaceAll("WorkBridge을", "WorkBridge를")
    .replaceAll("WorkBridge은", "WorkBridge는")
    .replaceAll("WorkBridge과", "WorkBridge와")
    .replaceAll("WorkBridge이 ", "WorkBridge가 ")
    .replaceAll("02-6925-4849", "02-1234-5678")
    .replaceAll("02-6925-4837", "02-1234-5678")
    .replaceAll("help@wishket.com", "help@workbridge.kr")
    .replaceAll("help@workbridge.kr", "help@workbridge.kr");
}

async function rewriteAssets(chunk) {
  const jobs = [];
  chunk = chunk.replace(/(?:src|srcset)="([^"]+)"/g, (full, value) => {
    const next = value
      .split(",")
      .map((part) => {
        const bits = part.trim().split(/\s+/);
        const url = bits[0];
        if (url.startsWith("/static/")) {
          const file = url.split("?")[0];
          jobs.push(download(`https://www.wishket.com${file}`, path.join(ASSET_DIR, file.replace(/^\//, ""))));
          bits[0] = `/wishket${file}`;
        } else if (url.startsWith("https://cdn.wishket.com/") || url.startsWith("https://media.wishket.com/")) {
          const clean = url.split("?")[0];
          const name = decodeURIComponent(new URL(clean).pathname.split("/").filter(Boolean).join("__")).replace(
            /[^\w.\-]+/g,
            "_",
          );
          jobs.push(download(clean, path.join(ASSET_DIR, "biz", name)));
          bits[0] = `/wishket/biz/${name}`;
        }
        return bits.join(" ");
      })
      .join(", ");
    return full.replace(value, next);
  });
  await Promise.all(jobs);
  return chunk;
}

function collectLinks(html) {
  const links = new Set();
  for (const match of html.matchAll(/(?:href|onclick)="[^"]*\/customer-support\/([^"'?#]+)/g)) {
    const slug = match[1].replace(/\/$/, "");
    if (!slug || slug === "client" || slug === "partner" || slug.startsWith("search")) continue;
    if (slug.includes("use-guide") || slug.includes("grade") || slug === "price") continue;
    links.add(slug);
  }
  return links;
}

async function savePage(slug, url) {
  const dest = path.join(TMP, `${slug.replaceAll("/", "__")}.html`);
  if (!fs.existsSync(dest) || fs.statSync(dest).size === 0) {
    const html = await fetchText(url);
    fs.mkdirSync(TMP, { recursive: true });
    fs.writeFileSync(dest, html);
  }
  return fs.readFileSync(dest, "utf8");
}

async function writeMarkup(name, html) {
  let chunk = extractGaia(html);
  chunk = await rewriteAssets(chunk);
  chunk = rewriteHrefs(chunk);
  chunk = rebrand(chunk);
  fs.writeFileSync(path.join(OUT_DIR, `${name}.html`), chunk);
  console.log(name, chunk.length, "wishket", chunk.includes("위시켓"));
  return chunk;
}

async function buildCss() {
  const cssUrl = "https://www.wishket.com/static/css/acquisition/customer_support/customer_support.css";
  const dest = path.join(TMP, "customer_support.css");
  await download(cssUrl, dest);
  let css = fs.readFileSync(dest, "utf8").replace(/^\uFEFF/, "");
  const assetUrls = [...css.matchAll(/url\((['"]?)([^'")]+)\1\)/g)].map((m) => m[2]);
  for (const raw of assetUrls) {
    if (!raw.startsWith("/static/")) continue;
    const file = raw.split("?")[0];
    await download(`https://www.wishket.com${file}`, path.join(ASSET_DIR, file.replace(/^\//, "")));
    css = css.replaceAll(raw, `/wishket${file}`);
  }

  const prefixPlugin = {
    postcssPlugin: "prefix-wk-cs",
    Rule(rule) {
      if (rule.parent?.type === "atrule" && /keyframes$/i.test(rule.parent.name)) return;
      rule.selectors = rule.selectors.map((selector) => {
        const sel = selector.trim();
        if (!sel) return sel;
        if (sel.startsWith("body.customer-support")) {
          return `.wk-root.customer-support${sel.slice("body.customer-support".length)}`;
        }
        if (sel === "body" || sel.startsWith("body.") || sel.startsWith("body ") || sel.startsWith("body:")) {
          return `.wk-root.customer-support${sel.slice(4)}`;
        }
        return `.wk-root.customer-support ${sel}`;
      });
    },
  };
  const result = await postcss([prefixPlugin]).process(css, { from: undefined });
  const extras = `
.wk-root.customer-support{background:#f5f6f8;height:auto;min-height:0}
.wk-root.customer-support .gaia{background:#f5f6f8}
.wk-root.customer-support li[data-href],
.wk-root.customer-support .faq-wrap[data-href]{cursor:pointer}
@media (max-width:1100px){
  .wk-root.customer-support{overflow-x:auto}
  .wk-root.customer-support .gaia{min-width:0;width:100%}
  .wk-root.customer-support .container,
  .wk-root.customer-support .container.cs-box{width:100%;max-width:1080px;padding-left:16px;padding-right:16px}
  .wk-root.customer-support .cs-box .search-text,
  .wk-root.customer-support .cs-box .search-text.large{width:min(400px,calc(100% - 76px))}
  .wk-root.customer-support .cs-box .faq-img-title{display:none}
  .wk-root.customer-support .cs-box header .flex-box{flex-wrap:wrap}
  .wk-root.customer-support .cs-box .support-content .cs-topic-box .faq-box-wrap{display:grid;grid-template-columns:1fr}
  .wk-root.customer-support .cs-box .support-content .cs-topic-box .faq-box-wrap .faq-box{width:100%}
  .wk-root.customer-support .top-10-faqs,
  .wk-root.customer-support .newbie-center{width:100%}
  .wk-root.customer-support .cs-box .support-content .top-10-faqs ol li{width:100%;box-sizing:border-box}
  .wk-root.customer-support .support-content > .flex-box{flex-direction:column}
  .wk-root.customer-support .detail-section{width:100%}
}
`;
  const marker = "/* CUSTOMER-SUPPORT */";
  for (const file of [path.join(ROOT, "src/styles/wishket-landing.css"), path.join(ROOT, "public/wishket-landing.css")]) {
    let current = fs.readFileSync(file, "utf8");
    const idx = current.indexOf(marker);
    if (idx >= 0) current = current.slice(0, idx).trimEnd();
    fs.writeFileSync(file, `${current}\n${marker}\n${result.css}\n${extras}`);
  }
  console.log("css", result.css.length);
}

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(TMP, { recursive: true });

const clientHtml = await savePage("client", "https://www.wishket.com/customer-support/client/");
const partnerHtml = await savePage("partner", "https://www.wishket.com/customer-support/partner/");
const pending = new Set([...collectLinks(clientHtml), ...collectLinks(partnerHtml)]);
const seen = new Set();

while (pending.size) {
  const slug = [...pending][0];
  pending.delete(slug);
  if (seen.has(slug)) continue;
  seen.add(slug);
  try {
    const html = await savePage(slug, `https://www.wishket.com/customer-support/${slug}`);
    for (const next of collectLinks(html)) {
      if (!seen.has(next)) pending.add(next);
    }
    console.log("fetched", slug, "queue", pending.size);
  } catch (error) {
    console.error("skip", slug, error.message);
  }
}

await writeMarkup("cs-client", clientHtml);
await writeMarkup("cs-partner", partnerHtml);
for (const slug of [...seen].sort()) {
  const file = path.join(TMP, `${slug.replaceAll("/", "__")}.html`);
  if (!fs.existsSync(file) || fs.statSync(file).size === 0) continue;
  const html = fs.readFileSync(file, "utf8");
  await writeMarkup(`cs-${slug.replaceAll("/", "-")}`, html);
}

const searchHtml = await savePage("search", "https://www.wishket.com/customer-support/search?q=계약");
await writeMarkup("cs-search", searchHtml);
await buildCss();
console.log("pages", seen.size + 3);
