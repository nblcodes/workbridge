import "server-only";

import path from "node:path";
import PDFDocument from "pdfkit";
import { PLATFORM_FEE_RATE } from "@/lib/constants";
import { formatDateTime, formatWon } from "@/lib/format";
import type { Contract, Profile, Project } from "@/lib/types";

export type ContractParties = Contract & {
  project: Project | null;
  client: Profile | null;
  freelancer: Profile | null;
};

const FONT = path.join(process.cwd(), "public", "wishket", "static", "fonts");

function party(profile: Profile | null, role: string) {
  const lines = [profile?.name ?? role];
  if (profile?.company_name) lines.push(profile.company_name);
  return lines.join(" · ");
}

/** 같은 계약이면 같은 파일이 나오도록 작성 시각을 마지막 서명 시각으로 고정합니다. */
export function renderContractPdf(
  contract: ContractParties,
  signatures: { client?: Buffer | null; freelancer?: Buffer | null } = {},
) {
  const signedAt = [contract.client_signed_at, contract.freelancer_signed_at].filter(Boolean).sort().at(-1);
  if (!signedAt) throw new Error("양측 서명이 끝난 계약만 계약서를 만들 수 있습니다.");
  const fee = Math.round(contract.amount * PLATFORM_FEE_RATE);

  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margin: 56,
      info: { Title: `WorkBridge 전자계약서 ${contract.id}`, Author: "WorkBridge", CreationDate: new Date(signedAt) },
    });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    doc.registerFont("body", path.join(FONT, "NotoSansKR-Regular.otf"));
    doc.registerFont("bold", path.join(FONT, "NotoSansKR-Bold.otf"));
    doc.font("bold").fontSize(20).text("외주 용역 전자계약서", { align: "center" });
    doc.moveDown(0.4).font("body").fontSize(10).fillColor("#616161").text(`계약 번호 ${contract.id}`, { align: "center" });
    doc.fillColor("#212121").moveDown(1.4);

    const rows: [string, string][] = [
      ["프로젝트", contract.project?.title ?? ""],
      ["의뢰인", party(contract.client, "의뢰인")],
      ["프리랜서(수급인)", party(contract.freelancer, "프리랜서")],
      ["계약 금액", `${formatWon(contract.amount)} (부가세 별도 여부는 당사자 협의에 따름)`],
      ["예상 기간", `${contract.duration_days}일`],
      ["플랫폼 수수료", `완료 정산 시 계약 금액의 ${PLATFORM_FEE_RATE * 100}% (${formatWon(fee)})를 공제합니다.`],
    ];
    for (const [label, value] of rows) {
      doc.font("bold").fontSize(11).text(label, { continued: false });
      doc.font("body").fontSize(11).text(value);
      doc.moveDown(0.6);
    }

    doc.moveDown(0.4).font("bold").fontSize(12).text("계약 내용");
    doc.moveDown(0.3).font("body").fontSize(10.5);
    const clauses = [
      "1. 수급인은 위 프로젝트의 과업을 수행하고, 의뢰인은 합의한 계약 금액을 지급합니다.",
      "2. 계약 금액은 WorkBridge가 에스크로로 보관하며, 의뢰인이 결과물을 확인하고 완료를 승인하면 수수료를 공제한 금액을 수급인에게 정산합니다.",
      "3. 수급인은 작업을 마치면 결과물을 납품하고, 의뢰인은 납품 내용을 검토합니다.",
      "4. 양 당사자는 계약 내용에 동의했으며, 아래 시각에 WorkBridge에서 전자적으로 서명했습니다.",
    ];
    for (const clause of clauses) doc.text(clause, { lineGap: 3 });

    doc.moveDown(1).font("bold").fontSize(12).text("서명");
    doc.moveDown(0.3).font("body").fontSize(10.5);
    const signTop = doc.y;
    const drawSign = (label: string, image: Buffer | null | undefined, x: number) => {
      doc.font("body").fontSize(10.5).fillColor("#212121").text(label, x, signTop, { width: 220 });
      if (image) doc.image(image, x, signTop + 18, { fit: [220, 70] });
      else doc.font("body").fontSize(10).fillColor("#757575").text("서명 이미지 없음", x, signTop + 36, { width: 220 });
    };
    drawSign(`의뢰인 ${contract.client?.name ?? ""} · ${formatDateTime(contract.client_signed_at!)}`, signatures.client, 56);
    drawSign(`프리랜서 ${contract.freelancer?.name ?? ""} · ${formatDateTime(contract.freelancer_signed_at!)}`, signatures.freelancer, 310);
    doc.y = signTop + 100;
    doc.x = 56;
    doc.moveDown(1.2).fontSize(9).fillColor("#757575").text(
      "이 문서는 WorkBridge가 양측 서명 직후 생성한 원본입니다. 파일의 SHA-256 해시가 블록체인에 기록되어 있으면, 내려받은 파일이 원본과 같은지 대조할 수 있습니다.",
    );
    doc.end();
  });
}
