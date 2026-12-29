import fs from "node:fs";
import path from "node:path";

const ROOT = "P:/projects/workbridge";
const DIR = path.join(ROOT, "src/components/landing/wishket-markup");

function mapHref(href, role) {
  if (!href) return href;
  if (href === "use-guide" || href === "./use-guide" || href.endsWith("/use-guide")) {
    return role === "partner" ? "/how?role=partner" : "/how";
  }
  if (href.includes("partner/use-guide")) return "/how?role=partner";
  if (href.includes("use-guide")) return "/how";
  const cs = href.match(/\/customer-support\/([^"'?#]+)/);
  if (cs) return `/customer-support/${cs[1].replace(/\/$/, "")}`;
  if (href.includes("/news-center")) return "/how";
  return href;
}

function patch(html, role) {
  html = html.replace(/onclick="location\.href='([^']+)';?"/g, (_, href) => `data-href="${mapHref(href, role)}"`);
  html = html.replace(/href="([^"]+)"/g, (_, href) => `href="${mapHref(href, role)}"`);
  html = html.replace(/onclick="getFAQList\(\)"/g, 'data-cs-search="1"');
  return html;
}

const files = fs.readdirSync(DIR).filter((name) => name.startsWith("cs-") && name.endsWith(".html"));
for (const name of files) {
  const file = path.join(DIR, name);
  const role = name.includes("partner") || /^cs-(1[1-9]|2[0-4])/.test(name) ? "partner" : "client";
  const next = patch(fs.readFileSync(file, "utf8"), role);
  fs.writeFileSync(file, next);
}

const index = [];
for (const name of files) {
  const match = name.match(/^cs-(\d+(?:-\d+){2})\.html$/);
  if (!match) continue;
  const html = fs.readFileSync(path.join(DIR, name), "utf8");
  const title =
    html.match(/<p class="[^"]*faq-title[^"]*">([^<]+)<\/p>/)?.[1] ||
    html.match(/<div class="[^"]*faq-detail-title[^"]*">([^<]+)<\/div>/)?.[1] ||
    html.match(/class="[^"]*title-2[^"]*"[^>]*>([^<]+)</)?.[1] ||
    "";
  const text = html
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const slug = match[1].replaceAll("-", "/");
  const group = html.includes("파트너스 고객센터") ? "partner" : html.includes("이용 팁") ? "tips" : "client";
  index.push({
    href: `/customer-support/${slug}`,
    title: title || text.slice(0, 40),
    text,
    group,
  });
}

fs.writeFileSync(path.join(DIR, "cs-search-index.json"), JSON.stringify(index));
console.log("patched", files.length, "indexed", index.length);
console.log("sample", index[0]);
console.log(
  "onclick left",
  files.some((name) => fs.readFileSync(path.join(DIR, name), "utf8").includes("onclick=")),
);
