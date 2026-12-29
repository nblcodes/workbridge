import fs from "node:fs";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import { createWriteStream } from "node:fs";
import postcss from "postcss";

const ROOT = "P:/projects/workbridge";
const TMP = path.join(ROOT, ".tmp-wishket/biz");
const OUT_DIR = path.join(ROOT, "src/components/landing/wishket-markup");
const ASSET_DIR = path.join(ROOT, "public/wishket/biz");
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const SOLUTION_CATS = [
  "brokerage_platform",
  "it_service",
  "internal_biz",
  "ai_ml",
  "commerce",
  "website",
  "marketing",
];

async function download(url, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  if (fs.existsSync(dest) && fs.statSync(dest).size > 0) return;
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  await pipeline(res.body, createWriteStream(dest));
}

function localName(url) {
  const parsed = new URL(url);
  const base = decodeURIComponent(parsed.pathname.split("/").filter(Boolean).join("__"));
  return base.replace(/[^\w.\-]+/g, "_");
}

async function saveRemote(url) {
  const clean = url.split("?")[0];
  const name = localName(clean);
  const dest = path.join(ASSET_DIR, name);
  await download(clean, dest);
  return `/wishket/biz/${name}`;
}

function mapHref(href) {
  if (!href) return href;
  if (href.startsWith("https://auth.wishket.com/login")) return "/login";
  if (href.startsWith("https://auth.wishket.com/signup")) return "/signup";
  if (href.includes("project/create") || href.includes("project/add") || href === "/projects/new") return "/projects/new";
  if (href.includes("similar-case-search")) return "/ai-estimate";
  if (href === "/projects" || href.startsWith("/projects?") || href.includes("/project/") || href.includes("/project?")) return "/projects";
  if (href.includes("/project")) return "/projects";
  if (href.includes("/partners")) return "/partners";
  if (href.includes("partner/grade")) return "/partner-grade";
  if (href.includes("/price")) return "/pricing";
  if (href.includes("partner/use-guide")) return "/how?role=partner";
  if (href.includes("use-guide")) return "/how";
  if (href.includes("customer-support/partner") && !href.includes("grade")) return "/customer-support/partner";
  if (href.includes("customer-support")) return "/customer-support/client";
  if (href.includes("company-intro")) return "/about";
  if (href.includes("trust-safety")) return "/trust-safety";
  if (href.includes("wishket-packages") || href.includes("/solution")) return "/solution";
  if (href.includes("/store")) {
    const cat = href.match(/category=([^&]+)/);
    if (cat) return `/store?category=${cat[1]}`;
    const id = href.match(/\/store\/(\d+)/);
    if (id) return `/store/${id[1]}`;
    return "/store";
  }
  if (href.includes("/enterprise")) return "/enterprise";
  if (href.startsWith("https://www.wishket.com") || href.startsWith("https://project.wishket.com") || href.startsWith("https://solution.wishket.com")) {
    return "/";
  }
  if (href.startsWith("https://") || href.startsWith("http://")) return "/signup";
  return href;
}

function rewriteHrefs(chunk) {
  return chunk.replace(/href="([^"]+)"/g, (_, href) => `href="${mapHref(href)}"`);
}

function rebrand(chunk) {
  return chunk
    .replaceAll("위시켓", "WorkBridge")
    .replaceAll("Wishket", "WorkBridge")
    .replaceAll("WorkBridge을", "WorkBridge를")
    .replaceAll("WorkBridge은", "WorkBridge는")
    .replaceAll("WorkBridge과", "WorkBridge와")
    .replaceAll("WorkBridge이 ", "WorkBridge가 ")
    .replaceAll("02-6925-4837", "02-1234-5678")
    .replaceAll("02-6925-4849", "02-1234-5678")
    .replaceAll("02-6925-4866", "02-1234-5678");
}

async function rewriteImages(chunk) {
  const jobs = [];
  const replaceUrl = (url) => {
    if (!/^https?:\/\//.test(url) && !url.startsWith("/_next/image")) return url;
    let media = url;
    if (url.includes("/_next/image/?url=")) {
      const encoded = url.split("url=")[1].split("&")[0];
      media = decodeURIComponent(encoded.replaceAll("&amp;", "&"));
    }
    if (!/^https?:\/\//.test(media)) return url;
    const local = `/wishket/biz/${localName(media.split("?")[0])}`;
    jobs.push(saveRemote(media).catch((error) => console.error("img fail", media, error.message)));
    return local;
  };

  chunk = chunk.replace(/\/_next\/image\/\?url=([^"'&\s]+)(?:&amp;[^"'\s]*)?/g, (full) => replaceUrl(full));
  chunk = chunk.replace(/https:\/\/(?:media|cdn)\.wishket\.com\/[^"'\\\s)]+/g, (url) => replaceUrl(url));
  chunk = chunk.replace(/\s+srcSet="[^"]*"/g, "");
  chunk = chunk.replace(/\s+srcset="[^"]*"/g, "");
  await Promise.all(jobs);
  return chunk;
}

function extractEnterpriseFaq(source) {
  const pairs = [];
  for (const match of source.matchAll(/\\"question\\":\\"(.*?)\\",\\"answer\\":\\"(.*?)\\"/g)) {
    pairs.push([
      match[1].replaceAll("\\\\n", "\n").replaceAll("\\n", "\n"),
      match[2].replaceAll("\\\\n", "\n").replaceAll("\\n", "\n"),
    ]);
  }
  return pairs;
}

function injectFaq(chunk, pairs) {
  const answers = new Map(pairs.map(([q, a]) => [q, a]));
  return chunk.replace(
    /<div class="box-border flex cursor-pointer items-center justify-between"><span class="([^"]+)">([^<]+)<\/span>(<svg[\s\S]*?<\/svg>)<\/div>/g,
    (full, cls, question, svg) => {
      const answer = answers.get(question) || answers.get(question.replaceAll("WorkBridge", "위시켓")) || "";
      const html = rebrand(answer).replaceAll("\n", "<br/>");
      return `<div class="wb-biz-faq-item"><div class="box-border flex cursor-pointer items-center justify-between"><span class="${cls}">${question}</span>${svg}</div><div class="wb-biz-faq-answer tracking-default typo-body16 text-w-gray-300">${html}</div></div>`;
    },
  );
}

async function buildEnterprise() {
  const source = fs.readFileSync(path.join(TMP, "enterprise.html"), "utf8");
  const start = source.indexOf('<div class="box-border bg-enterprise-hero');
  const end = source.indexOf('data-testid="footer"');
  if (start < 0 || end < 0) throw new Error("enterprise bounds missing");
  let chunk = source.slice(start, end);
  const lastDiv = chunk.lastIndexOf("<div");
  chunk = chunk.slice(0, lastDiv);
  chunk = chunk.replaceAll("translate-y-10 opacity-0", "translate-y-0 opacity-100");
  chunk = chunk.replaceAll("opacity-0", "opacity-100");
  chunk = await rewriteImages(chunk);
  chunk = injectFaq(chunk, extractEnterpriseFaq(source));
  chunk = rewriteHrefs(chunk);
  chunk = rebrand(chunk);
  fs.writeFileSync(path.join(OUT_DIR, "enterprise.html"), chunk);
  console.log("enterprise", chunk.length, "faq", chunk.includes("wb-biz-faq-answer"), "wishket", chunk.includes("위시켓"));
}

async function buildSolution() {
  for (const slug of SOLUTION_CATS) {
    let chunk = fs.readFileSync(path.join(TMP, "rendered", `${slug}.html`), "utf8");
    chunk = chunk.replaceAll('target="_blank"', "");
    chunk = chunk.replace(/href="\/store\/wishket-packages\/package\/\d+\/"/g, 'href="/projects/new"');
    chunk = await rewriteImages(chunk);
    chunk = rewriteHrefs(chunk);
    chunk = rebrand(chunk);
    fs.writeFileSync(path.join(OUT_DIR, `solution-${slug}.html`), chunk);
    console.log("solution", slug, chunk.length, "cards", (chunk.match(/role="card"/g) || []).length);
  }
}

function extractStorePage(html) {
  const start = html.indexOf('<div class="page">');
  const end = html.indexOf("<footer");
  if (start < 0 || end < 0) throw new Error("store bounds missing");
  return html.slice(start, end);
}

async function rewriteStoreAssets(chunk) {
  const jobs = [];
  chunk = chunk.replace(/(?:src|srcset)="([^"]+)"/g, (full, value) => {
    const next = value
      .split(",")
      .map((part) => {
        const bits = part.trim().split(/\s+/);
        const url = bits[0];
        if (url.startsWith("/static/")) {
          const dest = path.join(ROOT, "public/wishket", url.replace(/^\//, "").split("?")[0]);
          jobs.push(download(`https://www.wishket.com${url.split("?")[0]}`, dest));
          bits[0] = `/wishket${url.split("?")[0]}`;
        } else if (url.startsWith("https://cdn.wishket.com/") || url.startsWith("https://media.wishket.com/")) {
          const local = `/wishket/biz/${localName(url.split("?")[0])}`;
          jobs.push(saveRemote(url).catch((error) => console.error("store img fail", url, error.message)));
          bits[0] = local;
        }
        return bits.join(" ");
      })
      .join(", ");
    return full.replace(value, next);
  });
  await Promise.all(jobs);
  return chunk;
}

async function buildStore() {
  const cats = ["all", "hosting", "domain", "ssl", "IDE", "coworkingspace", "service_solution", "message_solution", "test_solution", "pg", "etc"];
  const ids = new Set();
  for (const cat of cats) {
    const source = fs.readFileSync(path.join(TMP, "store", `${cat}.html`), "utf8");
    let chunk = extractStorePage(source);
    for (const match of chunk.matchAll(/\/store\/(\d+)\//g)) ids.add(match[1]);
    chunk = await rewriteStoreAssets(chunk);
    chunk = rewriteHrefs(chunk);
    chunk = rebrand(chunk);
    const name = cat === "all" ? "store.html" : `store-${cat}.html`;
    fs.writeFileSync(path.join(OUT_DIR, name), chunk);
    console.log("store", cat, chunk.length);
  }

  for (const id of ids) {
    const url = `https://www.wishket.com/store/${id}/`;
    const dest = path.join(TMP, "store", `detail-${id}.html`);
    await download(url, dest);
    const source = fs.readFileSync(dest, "utf8");
    let chunk = extractStorePage(source);
    chunk = await rewriteStoreAssets(chunk);
    chunk = rewriteHrefs(chunk);
    chunk = rebrand(chunk);
    fs.writeFileSync(path.join(OUT_DIR, `store-${id}.html`), chunk);
    console.log("store detail", id, chunk.length);
  }
}

async function buildStoreCss() {
  const cssUrl = "https://www.wishket.com/static/css/store/store-legacy.css";
  const dest = path.join(TMP, "css/store-legacy.css");
  await download(cssUrl, dest);
  let css = fs.readFileSync(dest, "utf8");
  const assetUrls = [...css.matchAll(/url\((['"]?)([^'")]+)\1\)/g)].map((m) => m[2]);
  for (const raw of assetUrls) {
    if (!raw.startsWith("/static/")) continue;
    const file = raw.split("?")[0];
    await download(`https://www.wishket.com${file}`, path.join(ROOT, "public/wishket", file.replace(/^\//, "")));
    css = css.replaceAll(raw, `/wishket${file}`);
  }

  const prefixPlugin = {
    postcssPlugin: "prefix-wk-store",
    Rule(rule) {
      if (rule.parent?.type === "atrule" && /keyframes$/i.test(rule.parent.name)) return;
      rule.selectors = rule.selectors.map((selector) => {
        const sel = selector.trim();
        if (!sel) return sel;
        if (sel.startsWith("body.store")) return `.wk-root.store${sel.slice("body.store".length)}`;
        if (sel === ".store" || sel.startsWith(".store.") || sel.startsWith(".store ") || sel.startsWith(".store:") || sel.startsWith(".store[")) {
          return `.wk-root${sel}`;
        }
        return `.wk-root.store ${sel}`;
      });
    },
  };
  const result = await postcss([prefixPlugin]).process(css, { from: undefined });
  const extras = `
.wk-root.store{background:#fff;height:auto;min-height:0}
.wk-root.store .page{padding:40px 0 80px}
.wk-root.store .content{width:1080px;margin:0 auto}
.wk-root.store .store-list-box{overflow:hidden;border:1px solid #dedede;margin-bottom:16px;padding:20px;background:#fff}
`;
  const marker = "/* STORE-PAGES */";
  for (const file of [path.join(ROOT, "src/styles/wishket-landing.css"), path.join(ROOT, "public/wishket-landing.css")]) {
    let current = fs.readFileSync(file, "utf8");
    const idx = current.indexOf(marker);
    if (idx >= 0) current = current.slice(0, idx).trimEnd();
    fs.writeFileSync(file, `${current}\n${marker}\n${result.css}\n${extras}`);
  }
}

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(ASSET_DIR, { recursive: true });
await buildEnterprise();
await buildSolution();
await buildStore();
await buildStoreCss();
console.log("done");
