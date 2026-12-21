import fs from "node:fs";
import path from "node:path";

const gaia = fs.readFileSync("src/components/landing/wishket-markup/gaia.html", "utf8");
const footer = fs.readFileSync("src/components/landing/wishket-markup/footer.html", "utf8");
const header = fs.readFileSync("src/components/landing/wishket-markup/header.html", "utf8");
const css = fs.readFileSync("src/styles/wishket-landing.css", "utf8");

const checks = {
  particleEul: gaia.includes("WorkBridge을"),
  particleEun: gaia.includes("WorkBridge은"),
  particleGwa: gaia.includes("WorkBridge과"),
  particleReul: gaia.includes("WorkBridge를"),
  particleNeun: gaia.includes("WorkBridge는"),
  particleWa: gaia.includes("WorkBridge와"),
  wishketPhone: footer.includes("02-6925-4849"),
  wishketEmail: footer.includes("help@wishket.com"),
  wishketCeo: footer.includes("박우범"),
  wishketBiz: footer.includes("209-81-57303"),
  wishketHome: footer.includes("https://www.wishket.com/"),
  blogWishket: gaia.includes("blog.wishket.com") || footer.includes("blog.wishket.com"),
  logoText: header.includes(">workbridge<"),
  brand: header.includes("WorkBridge"),
};

console.log(checks);

const urls = [...css.matchAll(/url\((['"]?)([^'")]+)\1\)/g)].map((m) => m[2]);
const bad = [...new Set(urls)].filter((u) => !u.startsWith("/wishket/") && !u.startsWith("data:"));
console.log("unrewritten", bad);

const extras = css.slice(css.lastIndexOf(".wk-root { font-family"));
console.log("\nEXTRAS START\n", extras.slice(0, 400));
console.log("dropdown override", extras.includes("dropdown-nav-container { display: none"));
console.log("sticky override", extras.includes("cta-sticky-section { display: none"));

const missing = [...new Set(urls)]
  .filter((u) => u.startsWith("/wishket/"))
  .filter((u) => !fs.existsSync(path.join("public", u)));
console.log("missing assets", missing.length);
missing.slice(0, 20).forEach((u) => console.log(u));
