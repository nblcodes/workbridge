import fs from "node:fs";

const css = fs.readFileSync("src/styles/wishket-landing.css", "utf8");
const raw = fs.readFileSync("public/wishket/css/acquisition.css", "utf8")
  + fs.readFileSync("public/wishket/css/general.css", "utf8")
  + fs.readFileSync("public/wishket/css/component.css", "utf8");

function findAll(source, needle, limit = 8) {
  const hits = [];
  let from = 0;
  while (hits.length < limit) {
    const i = source.indexOf(needle, from);
    if (i < 0) break;
    hits.push(source.slice(i, i + 280).replace(/\n/g, " "));
    from = i + needle.length;
  }
  return hits;
}

const needles = [
  "nav-logo",
  ".header{",
  ".header-nav",
  ".introduction{",
  "client-logo-carousel",
  "cta-sticky-section",
  "dropdown-nav-container",
  "process-img",
  "question-answer-block",
  "body.landing",
  ".landing .introduction",
  "logo-item",
  "rolling-portfolio-content",
  "btn-portfolio-tab",
  "font-family",
];

console.log("=== PREFIXED ===");
for (const n of needles) {
  const hits = findAll(css, n.includes("body") ? n.replace("body.landing", ".wk-root.landing") : n);
  console.log(`\n# ${n} (${hits.length})`);
  hits.slice(0, 3).forEach((h) => console.log(h));
}

console.log("\n=== RAW ===");
for (const n of ["nav-logo", ".introduction{", "client-logo-carousel", "body.landing", "font-family:NotoSansKR", "cta-sticky-section{", "dropdown-nav-container{"]) {
  const hits = findAll(raw, n);
  console.log(`\n# ${n} (${hits.length})`);
  hits.slice(0, 2).forEach((h) => console.log(h));
}
