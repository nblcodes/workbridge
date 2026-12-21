import fs from "node:fs";

const html = fs.readFileSync(".tmp-wishket/intro/company-intro.html", "utf8");
const classes = fs.readFileSync(".tmp-wishket/intro/classes.txt", "utf8");
console.log(classes);
console.log("\n==== IMGS ====");
console.log(fs.readFileSync(".tmp-wishket/intro/imgs.txt", "utf8"));

const start = html.indexOf("세상이 일하는 방식을 변화시키는 사람들");
console.log("\nTITLE IDX", start);
if (start >= 0) {
  const sliceStart = Math.max(0, start - 1500);
  fs.writeFileSync(".tmp-wishket/intro/content-head.html", html.slice(sliceStart, start + 4000));
}

const about = html.indexOf("ABOUT WISHKET");
console.log("ABOUT IDX", about);
const history = html.indexOf("HISTORY");
console.log("HISTORY IDX", history);
const product = html.indexOf("PRODUCT");
console.log("PRODUCT IDX", product);
const clients = html.indexOf("CLIENTS");
console.log("CLIENTS IDX", clients);
const contact = html.indexOf("CONTACT US");
console.log("CONTACT IDX", contact);
const footer = html.indexOf("서비스 전체보기");
console.log("FOOTER IDX", footer);

if (start >= 0 && footer > start) {
  // walk back to a nearby opening tag
  const contentStart = html.lastIndexOf("<div", start);
  fs.writeFileSync(".tmp-wishket/intro/content-raw.html", html.slice(Math.max(0, start - 2500), footer));
  console.log("wrote content-raw", footer - (start - 2500));
}
