import fs from "node:fs";
import path from "node:path";

const root = path.resolve("P:/projects/workbridge");
const html = fs.readFileSync(path.join(root, ".tmp-wishket/home.html"), "utf8");
const outDir = path.join(root, ".tmp-wishket");
fs.mkdirSync(outDir, { recursive: true });

const header = html.match(/<header class="header">[\s\S]*?<\/header>/);
const gaia = html.match(/<div class="gaia">([\s\S]*?)<div class="footer-margin-remover">/);
const footer = html.match(/<footer class="footer">[\s\S]*?<\/footer>/);
const sticky = html.match(/class="[^"]*fixed[^"]*"[\s\S]{0,200}/);

if (header) fs.writeFileSync(path.join(outDir, "header.html"), header[0]);
if (gaia) fs.writeFileSync(path.join(outDir, "gaia.html"), gaia[1].replace(/<\/div>\s*$/, ""));
if (footer) fs.writeFileSync(path.join(outDir, "footer.html"), footer[0]);

const classes = [...html.matchAll(/class="([^"]+)"/g)].map((m) => m[1]);
fs.writeFileSync(path.join(outDir, "classes.txt"), [...new Set(classes)].join("\n"));

const urls = new Set();
for (const m of html.matchAll(/(?:src|href|srcset)="([^"]+)"/g)) {
  for (const part of m[1].split(",")) {
    const url = part.trim().split(" ")[0];
    if (url) urls.add(url);
  }
}
for (const cssFile of ["general.css", "component.css", "acquisition.css"]) {
  const css = fs.readFileSync(path.join(root, ".tmp-wishket/css", cssFile), "utf8");
  for (const m of css.matchAll(/url\((['"]?)([^'")]+)\1\)/g)) urls.add(m[2]);
}
fs.writeFileSync(path.join(outDir, "urls.txt"), [...urls].sort().join("\n"));

console.log({
  header: header?.[0].length ?? 0,
  gaia: gaia?.[1].length ?? 0,
  footer: footer?.[0].length ?? 0,
  classes: new Set(classes).size,
  urls: urls.size,
  sticky: Boolean(sticky),
});
