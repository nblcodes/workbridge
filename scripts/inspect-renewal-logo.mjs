import fs from "node:fs";

const css = fs.readFileSync("public/wishket/css/general.css", "utf8");
const needles = [
  "header.header .header-nav .nav-logo-wrapper{",
  "header.header .header-nav .nav-logo{",
  "header.header .header-nav{",
  "header.header .header-nav .container{",
  "base-nav-landing-renewal",
  "header.header .sticky",
  "header-service-nav",
];
for (const needle of needles) {
  let from = 0;
  let n = 0;
  console.log("\n====", needle);
  while (n < 3) {
    const i = css.indexOf(needle, from);
    if (i < 0) break;
    console.log(css.slice(i, i + 420));
    from = i + needle.length;
    n += 1;
  }
}
