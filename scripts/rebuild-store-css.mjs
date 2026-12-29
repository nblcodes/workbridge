import fs from "node:fs";
import path from "node:path";
import postcss from "postcss";

const ROOT = "P:/projects/workbridge";
const css = fs.readFileSync(path.join(ROOT, ".tmp-wishket/biz/css/store-legacy.css"), "utf8").replace(/^\uFEFF/, "");

const prefixPlugin = {
  postcssPlugin: "prefix-wk-store",
  Rule(rule) {
    if (rule.parent?.type === "atrule" && /keyframes$/i.test(rule.parent.name)) return;
    rule.selectors = rule.selectors.map((selector) => {
      const sel = selector.trim();
      if (!sel) return sel;
      if (sel.startsWith("body.store")) return `.wk-root.store${sel.slice("body.store".length)}`;
      if (sel === ".store" || sel.startsWith(".store.") || sel.startsWith(".store ") || sel.startsWith(".store:") || sel.startsWith(".store[")) {
        return `.wk-root${sel}`;
      }
      return `.wk-root.store ${sel}`;
    });
  },
};

const result = await postcss([prefixPlugin]).process(css, { from: undefined });
const extras = `
.wk-root.store{background:#fff;height:auto;min-height:0}
.wk-root.store .page{padding:40px 0 80px}
.wk-root.store .content{width:1080px;margin:0 auto}
.wk-root.store .store-list-box{overflow:hidden;border:1px solid #dedede;margin-bottom:16px;padding:20px;background:#fff}
`;
const marker = "/* STORE-PAGES */";
for (const file of [path.join(ROOT, "src/styles/wishket-landing.css"), path.join(ROOT, "public/wishket-landing.css")]) {
  let current = fs.readFileSync(file, "utf8");
  const idx = current.indexOf(marker);
  if (idx >= 0) current = current.slice(0, idx).trimEnd();
  fs.writeFileSync(file, `${current}\n${marker}\n${result.css}\n${extras}`);
}
console.log("rewrote store css", result.css.length);
