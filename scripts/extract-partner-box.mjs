import fs from "node:fs";

const html = fs.readFileSync(".tmp-wishket/pages/partners.html", "utf8");
const start = html.indexOf("partners-list-box");
fs.writeFileSync(".tmp-wishket/pages/partner-card-snippet.html", html.slice(start, start + 4500));
console.log(html.slice(start, start + 400));
