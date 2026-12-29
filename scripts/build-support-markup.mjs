import fs from "node:fs";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import { createWriteStream } from "node:fs";

const ROOT = "P:/projects/workbridge";
const TMP = path.join(ROOT, ".tmp-wishket/support");
const OUT_DIR = path.join(ROOT, "src/components/landing/wishket-markup");
const ASSET_DIR = path.join(ROOT, "public/wishket/use-guide");
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

function extractBalancedDiv(source, start) {
  let i = start;
  let depth = 0;
  while (i < source.length) {
    if (source.startsWith("<div", i) && (i + 4 >= source.length || " >".includes(source[i + 4]))) {
      depth += 1;
      i += 4;
      continue;
    }
    if (source.startsWith("</div>", i)) {
      depth -= 1;
      i += 6;
      if (depth === 0) return source.slice(start, i);
      continue;
    }
    i += 1;
  }
  throw new Error("unbalanced div");
}

async function download(url, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  if (fs.existsSync(dest) && fs.statSync(dest).size > 0) return;
  const res = await fetch(url, { headers: { "User-Agent": UA, Referer: "https://support.wishket.com/" } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  await pipeline(res.body, createWriteStream(dest));
}

function localAssetPath(mediaUrl) {
  const parsed = new URL(mediaUrl);
  const marker = "/use-guide/";
  const idx = parsed.pathname.indexOf(marker);
  const rel = idx >= 0 ? parsed.pathname.slice(idx + marker.length) : parsed.pathname.replace(/^\//, "");
  return `/wishket/use-guide/${rel}`;
}

async function rewriteImages(chunk) {
  const jobs = [];

  const save = (mediaUrl) => {
    if (!mediaUrl.includes("media.wishket.com") || !mediaUrl.includes("/use-guide/")) return mediaUrl;
    const local = localAssetPath(mediaUrl);
    const dest = path.join(ASSET_DIR, local.replace("/wishket/use-guide/", ""));
    jobs.push(download(mediaUrl.split("?")[0], dest));
    return local;
  };

  chunk = chunk.replace(/\/_next\/image\/\?url=([^"'&\s]+)(?:&amp;[^"'\s]*)?/g, (_, encoded) => {
    const media = decodeURIComponent(encoded.replaceAll("&amp;", "&"));
    return save(media);
  });

  chunk = chunk.replace(/https:\/\/media\.wishket\.com\/images\/wishket\/support\/use-guide\/[^"'\\\s)]+/g, (url) =>
    save(url),
  );

  chunk = chunk.replace(/\s+srcSet="[^"]*"/g, "");
  chunk = chunk.replace(/\s+srcset="[^"]*"/g, "");
  await Promise.all(jobs);
  return chunk;
}

function mapHref(href) {
  if (href.startsWith("https://auth.wishket.com/login")) return "/login";
  if (href.startsWith("https://auth.wishket.com/signup")) return "/signup";
  if (href.includes("partner/use-guide")) return "/how?role=partner";
  if (href.includes("client/use-guide") || href.replace(/\/$/, "").endsWith("use-guide")) return "/how";
  if (href.includes("partner/grade")) return "/partner-grade";
  if (href.includes("/price")) return "/pricing";
  if (href.includes("company-intro")) return "/about";
  if (href.includes("trust-safety")) return "/trust-safety";
  if (href.includes("project/create") || href.includes("project/add")) return "/projects/new";
  if (href.includes("/project")) return "/projects";
  if (href.includes("/partners")) return "/partners";
  if (href.includes("walla.my")) return "/signup";
  if (href.includes("customer-support/partner") && !href.includes("grade") && !href.includes("use-guide")) {
    return "/customer-support/partner";
  }
  if (href.includes("customer-support")) return "/customer-support/client";
  if (href.startsWith("https://www.wishket.com")) return "/";
  return href;
}

function rewriteHrefs(chunk) {
  return chunk.replace(/href="([^"]+)"/g, (_, href) => `href="${mapHref(href)}"`);
}

function rebrand(chunk) {
  return chunk
    .replaceAll("위시켓", "WorkBridge")
    .replaceAll("Wishket", "WorkBridge")
    .replaceAll("WorkBridge을", "WorkBridge를")
    .replaceAll("WorkBridge은", "WorkBridge는")
    .replaceAll("WorkBridge과", "WorkBridge와")
    .replaceAll("WorkBridge이 ", "WorkBridge가 ");
}

function adaptGrade(chunk) {
  chunk = chunk.replace(
    "12만 명의 파트너의 활동 데이터를 기반으로 엄선한\n파트너 등급을 확인해 보세요.",
    "파트너의 활동 데이터를 기반으로 엄선한\n파트너 등급을 확인해 보세요.",
  );
  chunk = chunk.replace(
    'class="tracking-default typo-title32 whitespace-pre-wrap font-bold text-w-gray-900 desktop:whitespace-nowrap">WorkBridge 파트너 등급을',
    'id="partner-grade-intro" class="tracking-default typo-title32 whitespace-pre-wrap font-bold text-w-gray-900 desktop:whitespace-nowrap">WorkBridge 파트너 등급을',
  );
  chunk = chunk.replace(
    '<div class="box-border block"><div class="box-border px-6 desktop:px-16 flex flex-col desktop:gap-20 desktop:pb-20 desktop:pt-0 gap-12 pt-12"><div class="box-border -mx-6 flex items-center justify-center gap-12 bg-w-primary-10 py-20 desktop:-mx-16">',
    '<div class="box-border block" id="prime-pro"><div class="box-border px-6 desktop:px-16 flex flex-col desktop:gap-20 desktop:pb-20 desktop:pt-0 gap-12 pt-12"><div class="box-border -mx-6 flex items-center justify-center gap-12 bg-w-primary-10 py-20 desktop:-mx-16">',
  );
  return chunk;
}

function adaptPrice(chunk) {
  const replacements = [
    ["<strong>무료</strong> (프로젝트 비용만 부담, 부가세 별도)", "<strong>무료</strong> (프로젝트 등록과 지원은 무료)"],
    ["프리미엄 서비스 이용 시 별도 요금 발생", "계약이 성사되기 전에는 이용요금이 발생하지 않습니다"],
    [">500만 원 이상<", ">모든 프로젝트<"],
    ["<strong>프로젝트 대금의 20%</strong>", "<strong>프로젝트 대금의 10%</strong>"],
    [">500만 원 미만<", ">정산 방식<"],
    ["<strong>프로젝트 대금의 25%</strong>", "<strong>완료 승인 후 수수료 차감</strong>"],
    [
      "프라임, 프로 등급 파트너는 모든 프로젝트에 20% 고정 수수료가 적용됩니다.",
      "거래가 완료되면 합의 금액의 10%가 플랫폼 수수료로 차감됩니다.",
    ],
    [
      "개인 파트너인 경우 원천징수 3.3%를 제한 금액이 지급됩니다.",
      "수수료를 제외한 금액이 파트너에게 정산됩니다.",
    ],
    [
      "사업자 파트너인 경우 부가세가 적용된 금액이 지급됩니다.",
      "프로젝트 등록과 지원에는 별도 이용요금이 없습니다.",
    ],
    [
      "WorkBridge 이용요금은 프로젝트를 실제로 진행하는 경우에만 발생하며, 진행 전(계약 전)까지는 이용요금이 발생하지 않습니다.",
      "WorkBridge 이용요금은 프로젝트를 실제로 진행하는 경우에만 발생하며, 진행 전(계약 전)까지는 이용요금이 발생하지 않습니다.",
    ],
    [
      "최종 수령금액은 사업자 파트너와 개인 파트너 간 세금 차이로 인해 다를 수 있습니다.",
      "결제는 토스페이먼츠 테스트 환경 또는 로컬 데모 결제로 진행되며 실결제는 발생하지 않습니다.",
    ],
    ["<strong>11,000,000원</strong> (10,000,000원 + 부가세 10%)", "<strong>10,000,000원</strong> (합의 금액)"],
    [
      "<strong>8,800,000원</strong> (이용요금을 제외한 프로젝트 대금 8,000,000원 + 부가세 10%)",
      "<strong>9,000,000원</strong> (이용요금 10%를 제외한 프로젝트 대금)",
    ],
    [
      "<strong>7,736,000원</strong> (이용요금을 제외한 프로젝트 대금 8,000,000원 - 원천징수 3.3%)",
      "<strong>9,000,000원</strong> (이용요금 10%를 제외한 프로젝트 대금)",
    ],
    [
      "개인 파트너는 원천징수 3.3%를 제한 금액이 지급되며 WorkBridge에서 세금 신고를 대행해드립니다.",
      "완료 승인이 끝나면 수수료를 제외한 대금이 파트너에게 정산됩니다.",
    ],
    [
      "법인사업자/개인사업자 파트너는 지급받을 금액에 대한 세금계산서 발행이 필요합니다.",
      "클라이언트는 계약 금액 기준으로 결제를 진행합니다.",
    ],
    [
      "정부지원사업과 같이 예외적으로 대금보호시스템 이용이 불가한 경우, 클라이언트와 파트너 간 계약을 체결하여 프로젝트를 진행하며, 파트너는 WorkBridge와 이용요금 계약을 체결합니다.",
      "정산 내역은 계약 상세 화면에서 수수료와 지급 금액을 확인할 수 있습니다.",
    ],
    ["(프로젝트 대금만 부담, 부가세 별도)", "(프로젝트 대금만 부담)"],
    ["(부가세 별도)", ""],
    ["(원천징수 3.3% 공제)", ""],
    [
      "정부지원사업과 같이 예외적으로 대금보호시스템 이용이 불가한 경우, 클라이언트와 파트너 간 계약을 체결하여 프로젝트를 진행하며,\n파트너는 WorkBridge와 이용요금 계약을 체결합니다.",
      "정산 내역은 계약 상세 화면에서 수수료와 지급 금액을 확인할 수 있습니다.",
    ],
    ["<strong>1,100,000원</strong> (1,000,000원 + 부가세 10%)", "<strong>1,000,000원</strong> (합의 금액)"],
    [
      "<strong>990,000원</strong> (이용요금을 제외한 프로젝트 대금 900,000원 + 부가세 10%)",
      "<strong>900,000원</strong> (이용요금 10%를 제외한 프로젝트 대금)",
    ],
    [
      "<strong>870,300원</strong> (이용요금을 제외한 프로젝트 대금 900,000원 - 원천징수 3.3%)",
      "<strong>900,000원</strong> (이용요금 10%를 제외한 프로젝트 대금)",
    ],
    ["세금계산서는 WorkBridge에서 발행해 드립니다.", "정산이 끝나면 파트너에게 이용요금을 제외한 대금이 지급됩니다."],
  ];

  for (const [from, to] of replacements) {
    chunk = chunk.replaceAll(from, to);
  }
  return chunk;
}

async function extractContent(file, kind) {
  const source = fs.readFileSync(file, "utf8");
  const start = source.indexOf('<div class="max-w-container auto-cols-1fr mx-auto grid w-full max-w-container');
  if (start < 0) throw new Error(`content start missing in ${file}`);
  let chunk = extractBalancedDiv(source, start);
  chunk = await rewriteImages(chunk);
  chunk = rewriteHrefs(chunk);
  chunk = rebrand(chunk);
  chunk = chunk.replace("mt-[60px] desktop:mt-0", "desktop:mt-0");
  if (kind === "grade") chunk = adaptGrade(chunk);
  if (kind === "price") chunk = adaptPrice(chunk);
  return chunk;
}

const grade = await extractContent(path.join(TMP, "grade.html"), "grade");
const price = await extractContent(path.join(TMP, "price.html"), "price");
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(path.join(OUT_DIR, "partner-grade.html"), grade);
fs.writeFileSync(path.join(OUT_DIR, "pricing.html"), price);

console.log("grade", grade.length, "price", price.length);
console.log("leftover wishket", grade.includes("위시켓") || price.includes("위시켓"));
console.log("next image leftover", grade.includes("/_next/image") || price.includes("/_next/image"));
console.log("media leftover", grade.includes("media.wishket.com") || price.includes("media.wishket.com"));
console.log("grade ids", grade.includes("partner-grade-intro"), grade.includes('id="prime-pro"'), grade.includes("boost-partner"));
console.log("price 10%", price.includes("프로젝트 대금의 10%"), "20% leftover", price.includes("20%"), "25% leftover", price.includes("25%"));
