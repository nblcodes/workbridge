import fs from "node:fs";

const css = fs.readFileSync("public/wishket/css/general.css", "utf8")
  + fs.readFileSync("public/wishket/css/component.css", "utf8");

function snippets(needle, n = 4) {
  let from = 0;
  let count = 0;
  while (count < n) {
    const i = css.indexOf(needle, from);
    if (i < 0) break;
    console.log("\n", css.slice(i, i + 320));
    from = i + needle.length;
    count += 1;
  }
}

snippets("nav-logo-wrapper{");
snippets(".nav-logo{");
snippets("header.header{");
snippets(".header-nav{");
snippets("position:fixed");
snippets("position:sticky");

const gaia = fs.readFileSync(".tmp-wishket/gaia.html", "utf8");
console.log("\nTMP GAIA START", gaia.slice(0, 80));
console.log("MARKUP GAIA START", fs.readFileSync("src/components/landing/wishket-markup/gaia.html", "utf8").slice(0, 80));

const particles = fs.readFileSync("src/components/landing/wishket-markup/gaia.html", "utf8");
for (const s of ["WorkBridge을", "WorkBridge은", "WorkBridge과", "WorkBridge를", "WorkBridge는", "WorkBridge와"]) {
  console.log(s, particles.includes(s));
}
