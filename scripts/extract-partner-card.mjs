import fs from "node:fs";

const html = fs.readFileSync(".tmp-wishket/pages/partners.html", "utf8");
const start = html.indexOf("list-item-partner");
console.log("list-item-partner", start);
const alt = html.indexOf("partner-list-item");
console.log("partner-list-item", alt);
const box = html.indexOf("partners-list-box");
console.log("partners-list-box", box);
const item = html.indexOf('class="list-item');
console.log("list-item", item, html.slice(item, item + 80));
const keys = ["list-box partner", "partner-summary", "partner_summary", "list-partner-box", "partner-item"];
for (const k of keys) console.log(k, html.indexOf(k));

const idx = html.indexOf("ja******");
console.log("name idx", idx);
fs.writeFileSync(".tmp-wishket/pages/partner-card-snippet.html", html.slice(Math.max(0, idx - 800), idx + 2500));

const search = fs.readFileSync(".tmp-wishket/pages/project.html", "utf8");
const r = search.indexOf("search-result-header");
console.log("search-result-header", r);
const s = search.indexOf("모집 마감 제외");
console.log("closed filter", s);
fs.writeFileSync(".tmp-wishket/pages/project-result-header.html", search.slice(Math.max(0, s - 600), s + 1800));
