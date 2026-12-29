import fs from "node:fs";
import path from "node:path";

const DIR = "P:/projects/workbridge/src/components/landing/wishket-markup";
const files = fs.readdirSync(DIR).filter((name) => /^cs-\d+(?:-\d+){2}\.html$/.test(name));
const index = files.map((name) => {
  const html = fs.readFileSync(path.join(DIR, name), "utf8");
  const title = html.match(/<div class="detail-title">([^<]+)<\/div>/)?.[1] || name;
  const body = html.match(/<div class="detail-contents[\s\S]*?<\/div>\s*<\/div>/)?.[0] ?? html;
  const text = body
    .replace(/<[^>]+>/g, " ")
    .replace(/&gt;/g, ">")
    .replace(/&lt;/g, "<")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
  const category = Number(name.split("-")[1]);
  const group = category >= 11 && category !== 23 ? "partner" : "client";
  return {
    href: `/customer-support/${name.slice(3, -5).replaceAll("-", "/")}`,
    title,
    text,
    group,
  };
});
fs.writeFileSync(path.join(DIR, "cs-search-index.json"), JSON.stringify(index));
console.log(index.length, index[0]?.title, index.find((item) => item.group === "partner")?.title);
