// 스크랩한 마크업의 구조 오류를 고칩니다. build-*.mjs로 마크업을 다시 만든 뒤 실행하세요.
//   node scripts/fix-markup.mjs
// 1. 루트가 닫힌 뒤 남은 조각을 잘라 냅니다. 남겨 두면 React hydration이 실패합니다.
// 2. 원문을 수집하지 못한 고객센터 글 링크를 상위 분류로 바꿉니다.
import fs from "node:fs";
import path from "node:path";

const DIR = path.join(process.cwd(), "src/components/landing/wishket-markup");
const VOID = new Set("area base br col embed hr img input link meta source track wbr".split(" "));
const TAG = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/g;

function strayCloseIndex(html) {
  let depth = 0;
  for (const match of html.matchAll(TAG)) {
    const name = match[2]?.toLowerCase();
    if (!name || VOID.has(name) || match[3].trimEnd().endsWith("/")) continue;
    depth += match[1] ? -1 : 1;
    if (depth < 0) return match.index;
  }
  return -1;
}

const files = fs.readdirSync(DIR).filter((name) => name.endsWith(".html"));
const articles = new Set(files.filter((name) => name.startsWith("cs-")).map((name) => name.slice(3, -5)));
let fixed = 0;

for (const name of files) {
  const file = path.join(DIR, name);
  const html = fs.readFileSync(file, "utf8");
  const stray = strayCloseIndex(html);
  let next = stray < 0 ? html : html.slice(0, stray);
  next = next.replace(/href="\/customer-support\/(\d+)\/(\d+)\/(\d+)"/g, (link, a, b, c) =>
    articles.has(`${a}-${b}-${c}`) ? link : `href="/customer-support/${a}/${b}"`,
  );
  if (next === html) continue;
  fs.writeFileSync(file, next);
  fixed += 1;
  console.log(`${name}: ${html.length - next.length}자 정리`);
}
console.log(`${fixed}개 파일 수정`);