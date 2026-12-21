import fs from "node:fs";

const html = fs.readFileSync("public/wishket/home.html", "utf8");
const headerStart = html.indexOf('<header class="header">');
const headerEnd = html.indexOf("</header>", headerStart) + 9;
const header = html.slice(headerStart, headerEnd);
const logoIdx = header.indexOf("nav-logo");
console.log("HEADER LOGO CONTEXT:\n", header.slice(Math.max(0, logoIdx - 200), logoIdx + 400));
console.log("\nHEADER LENGTH", header.length);

const gaiaStart = html.indexOf('<div class="gaia">');
console.log("\nGAIA START", html.slice(gaiaStart, gaiaStart + 120));

const footerStart = html.indexOf('<footer class="footer">');
console.log("\nFOOTER START", footerStart);
