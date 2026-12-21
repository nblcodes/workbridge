import fs from "node:fs";

const css = fs.readFileSync("src/styles/wishket-landing.css", "utf8");
const lines = css.split(/\n/);
console.log("lines", lines.length, "line13 len", lines[12]?.length);
for (const col of [51050, 54504, 54531]) {
  console.log("\nCOL", col);
  console.log(lines[12].slice(Math.max(0, col - 180), col + 180));
}

// find suspicious sequences
const suspects = [";}", ";;", "{;", "@media", "*:", "progid", "expression(", "behavior:"];
for (const s of suspects) {
  console.log(s, css.split(s).length - 1);
}
