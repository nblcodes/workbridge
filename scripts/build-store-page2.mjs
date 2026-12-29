import fs from "node:fs";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import { createWriteStream } from "node:fs";

const ROOT = "P:/projects/workbridge";
const TMP = path.join(ROOT, ".tmp-wishket/biz");
const OUT_DIR = path.join(ROOT, "src/components/landing/wishket-markup");
const ASSET_DIR = path.join(ROOT, "public/wishket/biz");
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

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
  await download(clean, path.join(ASSET_DIR, name));
  return `/wishket/biz/${name}`;
}

function mapHref(href) {
  if (!href) return href;
  if (href.startsWith("https://auth.wishket.com/login")) return "/login";
  if (href.startsWith("https://auth.wishket.com/signup")) return "/signup";
  if (href.includes("/store")) {
    const cat = href.match(/category=([^&]+)/);
    if (cat) return `/store?category=${cat[1]}`;
    if (href.includes("page=2")) return "/store?page=2";
    const id = href.match(/\/store\/(\d+)/);
    if (id) return `/store/${id[1]}`;
    return "/store";
  }
  if (href.startsWith("?") && href.includes("page=2")) return "/store?page=2";
  if (href.startsWith("https://") || href.startsWith("http://")) return "/signup";
  return href;
}

function rebrand(chunk) {
  return chunk
    .replaceAll("위시켓", "WorkBridge")
    .replaceAll("Wishket", "WorkBridge")
    .replaceAll("WorkBridge을", "WorkBridge를")
    .replaceAll("WorkBridge은", "WorkBridge는")
    .replaceAll("WorkBridge과", "WorkBridge와")
    .replaceAll("/wishket/biz/thumbnail__None__IT______.png", "/wishket/biz/workbridge-store-thumb.svg");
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
          jobs.push(saveRemote(url).catch((error) => console.error("img fail", url, error.message)));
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

function extractStorePage(html) {
  const start = html.indexOf('<div class="page">');
  const end = html.indexOf("<footer");
  return html.slice(start, end);
}

const source = fs.readFileSync(path.join(TMP, "store/page2.html"), "utf8");
let chunk = extractStorePage(source);
const ids = [...chunk.matchAll(/\/store\/(\d+)\//g)].map((m) => m[1]);
chunk = await rewriteStoreAssets(chunk);
chunk = chunk.replace(/href="([^"]+)"/g, (_, href) => `href="${mapHref(href)}"`);
chunk = rebrand(chunk);
fs.writeFileSync(path.join(OUT_DIR, "store-page2.html"), chunk);
console.log("page2", chunk.length, "ids", ids.join(","));

for (const id of new Set(ids)) {
  const dest = path.join(TMP, "store", `detail-${id}.html`);
  await download(`https://www.wishket.com/store/${id}/`, dest);
  let detail = extractStorePage(fs.readFileSync(dest, "utf8"));
  detail = await rewriteStoreAssets(detail);
  detail = detail.replace(/href="([^"]+)"/g, (_, href) => `href="${mapHref(href)}"`);
  detail = rebrand(detail);
  fs.writeFileSync(path.join(OUT_DIR, `store-${id}.html`), detail);
  console.log("detail", id, detail.length);
}
