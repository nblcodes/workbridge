import fs from "node:fs";
import path from "node:path";
import { createWriteStream } from "node:fs";
import { pipeline } from "node:stream/promises";

const root = path.resolve("P:/projects/workbridge");
const destDir = path.join(root, "public/wishket/intro");
const fontDir = path.join(root, "public/wishket/fonts/Pretendard");
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const images = [
  "header_logo.png",
  "rolling_desktop_0.png",
  "rolling_desktop_1.png",
  "rolling_desktop_2.png",
  "rolling_desktop_3.png",
  "rolling_desktop_4.png",
  "about_0.png",
  "about_1.png",
  "safety_logo.png",
  "safety_banner_desktop.png",
  "safety_banner_mobile.png",
  "safety_banner_bg.png",
  "company_logo_desktop.png",
  "company_logo_mobile.png",
  "map_desktop.png",
  "map_mobile.png",
  "history_2012_0.png",
  "history_2013_0.png",
  "history_2013_1.png",
  "history_2013_2.png",
  "history_2014_0.png",
  "history_2014_1.png",
  "history_2015_0.png",
  "history_2016_0.png",
  "history_2016_1.png",
  "history_2017_0.png",
  "history_2017_1.png",
  "history_2018_0.png",
  "history_2019_0.png",
  "history_2019_1.png",
  "history_2019_2.png",
  "history_2019_3.png",
  "history_2020_0.png",
  "history_2020_1.png",
  "history_2020_2.png",
  "history_2022_0.png",
  "history_2023_0.png",
  "history_2023_1.png",
  "history_2023_2.png",
  "history_2024_0.png",
  "history_2024_1.png",
  "history_2025_0.png",
  "history_2025_1.png",
  "history_2025_2.png",
];

const fonts = [
  "Pretendard-Light.subset.woff2",
  "Pretendard-Regular.subset.woff2",
  "Pretendard-Medium.subset.woff2",
  "Pretendard-Bold.subset.woff2",
];

async function download(url, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  if (fs.existsSync(dest) && fs.statSync(dest).size > 0) return "skip";
  const res = await fetch(url, { headers: { "User-Agent": UA, Referer: "https://support.wishket.com/" } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  await pipeline(res.body, createWriteStream(dest));
  return "ok";
}

let ok = 0;
let skip = 0;
let fail = 0;
for (const name of images) {
  try {
    const status = await download(
      `https://media.wishket.com/images/wishket/support/company-intro/${name}`,
      path.join(destDir, name),
    );
    status === "skip" ? skip++ : ok++;
  } catch (error) {
    fail++;
    console.error("FAIL", name, error.message);
  }
}
for (const name of fonts) {
  try {
    const status = await download(`https://media.wishket.com/fonts/Pretendard/${name}`, path.join(fontDir, name));
    status === "skip" ? skip++ : ok++;
  } catch (error) {
    fail++;
    console.error("FAIL", name, error.message);
  }
}
console.log({ ok, skip, fail, images: images.length, fonts: fonts.length });
