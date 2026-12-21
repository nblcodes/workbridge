import fs from "node:fs";

const files = ["public/wishket-landing.css", "src/styles/wishket-landing.css"];
const oldBlock = `.wk-root.landing .introduction .introduction-guide { margin-right: 16px; }
.wk-root.landing .introduction .introduction-guide .title-wrapper { width: 600px; }`;
const newBlock = `.wk-root.landing .introduction > .container {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 24px;
}
.wk-root.landing .introduction > .container::after { display: none; }
.wk-root.landing .introduction .introduction-guide {
  float: none;
  margin: 40px 0 32px;
  flex: 1 1 auto;
  max-width: 590px;
}
.wk-root.landing .introduction .introduction-guide .title-wrapper {
  width: auto;
  max-width: 590px;
}
.wk-root.landing .introduction .introduction-img {
  float: none;
  flex: 0 0 466px;
}`;

for (const file of files) {
  let css = fs.readFileSync(file, "utf8");
  if (!css.includes(oldBlock)) {
    console.log("block missing", file);
  } else {
    css = css.replace(oldBlock, newBlock);
    fs.writeFileSync(file, css);
    console.log("patched", file);
  }
}
