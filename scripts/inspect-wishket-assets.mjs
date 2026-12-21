import fs from "node:fs";
import path from "node:path";

const html = fs.readFileSync("public/wishket/home.html", "utf8");
const cssHrefs = [...html.matchAll(/href="([^"]+\.css[^"]*)"/g)].map((m) => m[1]);
console.log("CSS HREFS");
cssHrefs.forEach((h) => console.log(h));

const headerStart = html.indexOf('<header class="header">');
const headerEnd = html.indexOf("</header>", headerStart) + 9;
const header = html.slice(headerStart, headerEnd);
const logoIdx = header.indexOf("nav-logo");
console.log("\nHEADER LOGO CONTEXT:\n", header.slice(Math.max(0, logoIdx - 250), logoIdx + 350));

const css = fs.readFileSync("src/styles/wishket-landing.css", "utf8");
const urls = [...css.matchAll(/url\((['"]?)([^'")]+)\1\)/g)].map((m) => m[2]);
const uniq = [...new Set(urls)];
const bad = uniq.filter((u) => !u.startsWith("/wishket/") && !u.startsWith("data:"));
console.log("\nCSS URL COUNT", uniq.length, "UNREWRITTEN", bad.length);
bad.forEach((u) => console.log(u));

const missing = uniq.filter((u) => u.startsWith("/wishket/") && !fs.existsSync(path.join("public", u)));
console.log("\nMISSING LOCAL", missing.length);
missing.slice(0, 50).forEach((u) => console.log(u));

function snippet(source, needle, n = 500) {
  const i = source.indexOf(needle);
  console.log(`\nSNIP ${needle} @ ${i}`);
  if (i >= 0) console.log(source.slice(i, i + n));
}

const rawGeneral = fs.readFileSync("public/wishket/css/general.css", "utf8");
snippet(rawGeneral, ".nav-logo{");
snippet(rawGeneral, "body{");
snippet(rawGeneral, "html,body");
snippet(css, ".wk-root .nav-logo{");
snippet(css, ".wk-root{");
snippet(css, "question-block.active");
snippet(css, "client-logo-carousel .logo-item");
snippet(css, ".wk-root.landing .cta-sticky-section.show");
