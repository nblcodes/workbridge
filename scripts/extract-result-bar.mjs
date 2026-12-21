import fs from "node:fs";

const html = fs.readFileSync(".tmp-wishket/pages/project.html", "utf8");
const i = html.indexOf("모집 마감 제외");
console.log(html.slice(i - 1200, i - 200));
const search = fs.readFileSync(".tmp-wishket/css/search.css", "utf8");
for (const key of ["project-list-view", "search-result", "sort-box", "result-header", "project-search"]) {
  console.log(key, search.includes(key));
}
