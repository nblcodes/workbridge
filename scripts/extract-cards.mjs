import fs from "node:fs";

const html = fs.readFileSync(".tmp-wishket/pages/project.html", "utf8");
const start = html.indexOf('<div class="project-info-box">');
const end = html.indexOf('<div class="project-info-box">', start + 10);
fs.writeFileSync(".tmp-wishket/pages/project-card-snippet.html", html.slice(start, end > start ? end : start + 6000));

const partners = fs.readFileSync(".tmp-wishket/pages/partners.html", "utf8");
const keys = ["partner-box", "partners-box", "partner-list", "search-partner", "partner_list", "list-partner"];
for (const k of keys) console.log(k, partners.indexOf(k));
const h = partners.indexOf("<h3");
console.log("h3", h, partners.slice(h, h + 200));
const list = partners.indexOf("partner-info");
console.log("partner-info", list);
fs.writeFileSync(".tmp-wishket/pages/partners-body-snippet.html", partners.slice(partners.indexOf("</header>"), partners.indexOf("</header>") + 7000));
