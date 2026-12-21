import fs from "node:fs";
import path from "node:path";
import { createWriteStream } from "node:fs";
import { pipeline } from "node:stream/promises";
import postcss from "postcss";

const root = path.resolve("P:/projects/workbridge");
const publicDir = path.join(root, "public/wishket");
const tmpDir = path.join(root, ".tmp-wishket");
const cssPublic = path.join(root, "public/wishket-landing.css");
const cssSrc = path.join(root, "src/styles/wishket-landing.css");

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

function rewriteAssetUrl(url) {
  if (url.startsWith("/static/")) return `/wishket${url.split("?")[0]}`;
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
      if (sel.startsWith("body.project-search")) return `.wk-root.project-search${sel.slice("body.project-search".length)}`;
      if (sel.startsWith("body.partners-list")) return `.wk-root.partners-list${sel.slice("body.partners-list".length)}`;
      if (sel.startsWith("body ")) return `.wk-root ${sel.slice(5)}`;
      if (sel.startsWith(".project-search")) return `.wk-root${sel}`;
      if (sel.startsWith(".partners-list")) return `.wk-root${sel}`;
      return `.wk-root ${sel}`;
    });
  },
};

const cssFiles = [
  ["https://www.wishket.com/static/css/project/search/search.css?260617", "search.css", "/static/css/project/search/"],
  ["https://www.wishket.com/static/css/component/component.css", "inner-component.css", "/static/css/component/"],
  ["https://www.wishket.com/static/css/stack/stack.css?231018", "stack.css", "/static/css/stack/"],
  ["https://www.wishket.com/static/css/acquisition/sticky_banner.css?241118", "sticky_banner.css", "/static/css/acquisition/"],
  ["https://www.wishket.com/static/css/partner/partner-legacy.css?250529", "partner-legacy.css", "/static/css/partner/"],
];

async function main() {
  fs.mkdirSync(path.join(tmpDir, "css"), { recursive: true });
  const combined = [];
  const assetUrls = new Set();

  for (const [url, file, baseDir] of cssFiles) {
    const dest = path.join(tmpDir, "css", file);
    await download(url, dest);
    const css = fs.readFileSync(dest, "utf8");
    combined.push(rewriteCssUrls(css, baseDir));
    for (const m of css.matchAll(/url\((['"]?)([^'")]+)\1\)/g)) assetUrls.add(m[2]);
  }

  const htmlBits = [
    fs.readFileSync(path.join(tmpDir, "pages/project.html"), "utf8"),
    fs.readFileSync(path.join(tmpDir, "pages/partners.html"), "utf8"),
  ].join("\n");
  for (const m of htmlBits.matchAll(/(?:src|srcset)="([^"]+)"/g)) {
    for (const part of m[1].split(",")) {
      const url = part.trim().split(/\s+/)[0];
      if (url) assetUrls.add(url);
    }
  }
  assetUrls.add("https://media.wishket.com/images/wishket/profile/onboarding/logos_marquee.png");

  let ok = 0;
  let skip = 0;
  let fail = 0;
  for (const url of assetUrls) {
    try {
      if (url.startsWith("https://media.wishket.com/")) {
        const dest = path.join(publicDir, "media", path.basename(url.split("?")[0]));
        const status = await download(url, dest);
        status === "skip" ? skip++ : ok++;
        continue;
      }
      if (!url.startsWith("/static/")) continue;
      if (url.includes("/js/") || url.endsWith(".js") || url.includes(".css")) continue;
      if (!/\.(svg|png|jpe?g|gif|webp|woff2?|otf|ico)(\?|$)/i.test(url)) continue;
      const dest = path.join(publicDir, url.split("?")[0].replace(/^\//, ""));
      const status = await download(`https://www.wishket.com${url}`, dest);
      status === "skip" ? skip++ : ok++;
    } catch (error) {
      fail++;
      console.error("FAIL", url, error.message);
    }
  }

  const result = await postcss([prefixPlugin]).process(combined.join("\n"), { from: undefined });
  const marker = "/* INNER-PAGES */";
  const extras = `
${marker}
.wk-root.project-search, .wk-root.partners-list, .wk-root.app-page { height: auto; min-height: 0; background: #fff; }
.wk-root.app-page { background: #f5f5f5; }
.wk-root.app-page .gaia, .wk-root.project-search .gaia, .wk-root.partners-list .gaia { background: #fff; }
`;
  for (const file of [cssPublic, cssSrc]) {
    let current = fs.readFileSync(file, "utf8");
    const idx = current.indexOf(marker);
    if (idx >= 0) current = current.slice(0, idx).trimEnd();
    fs.writeFileSync(file, `${current}\n${result.css}\n${extras}`);
  }

  console.log({ css: cssFiles.length, ok, skip, fail });
}

await main();
