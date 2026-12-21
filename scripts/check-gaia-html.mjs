import fs from "node:fs";

const html = fs.readFileSync("src/components/landing/wishket-markup/gaia.html", "utf8");
const voids = new Set(["img", "br", "hr", "input", "meta", "link", "source", "area", "col", "embed", "wbr"]);
const stack = [];
const re = /<\/?([a-zA-Z0-9]+)([^>]*)>/g;
let m;
while ((m = re.exec(html))) {
  const tag = m[1].toLowerCase();
  const full = m[0];
  if (voids.has(tag) || full.endsWith("/>")) continue;
  if (full.startsWith("</")) {
    const last = stack.pop();
    if (last !== tag) {
      console.log("mismatch", { expected: last, got: tag, at: m.index, context: html.slice(Math.max(0, m.index - 80), m.index + 40) });
      if (stack.length > 40) break;
    }
  } else {
    stack.push(tag);
  }
}
console.log("unclosed", stack);
console.log("length", html.length);
