import fs from "node:fs";

const html = fs.readFileSync(".tmp-wishket/pages/project.html", "utf8");
const stickyEnd = html.indexOf("</ul></div>", html.indexOf("prevent-market-escape-sticky"));
fs.writeFileSync(".tmp-wishket/pages/project-main-snippet.html", html.slice(stickyEnd, stickyEnd + 8000));

const partners = fs.readFileSync(".tmp-wishket/pages/partners.html", "utf8");
const p = partners.indexOf("파트너스 찾기");
fs.writeFileSync(".tmp-wishket/pages/partners-main-snippet.html", partners.slice(Math.max(0, p - 600), p + 4000));

const gaia = fs.readFileSync("src/components/landing/wishket-markup/gaia.html", "utf8");
const stats = [...gaia.matchAll(/number-info-count[^>]*>([^<]+)/g)].map((m) => m[1]);
console.log({ stickyEnd, stats, projectSnippet: 8000 });
