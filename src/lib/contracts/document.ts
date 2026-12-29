import "server-only";

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { anchorContractHash, isChainConfigured, readAnchoredHash } from "@/lib/contracts/chain";
import { renderContractPdf, type ContractParties } from "@/lib/contracts/pdf";
import { isSupabaseConfigured } from "@/lib/config";
import { getContract } from "@/lib/data";
import * as demo from "@/lib/demo/store";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ContractDocument } from "@/lib/types";

const BUCKET = "contracts";

function sha256(bytes: Buffer) {
  return createHash("sha256").update(bytes).digest("hex");
}

function demoFile(name: string) {
  return path.join(process.cwd(), ".data", "contracts", name);
}

function signatureName(contractId: string, role: "client" | "freelancer") {
  return `${contractId}-${role}.png`;
}

async function readDocument(contractId: string) {
  if (!isSupabaseConfigured()) return demo.demoGetContractDocument(contractId);
  const { data, error } = await createAdminClient().from("contract_documents").select("*").eq("contract_id", contractId).maybeSingle();
  if (error) throw new Error(error.message);
  return (data as ContractDocument | null) ?? null;
}

async function writeDocument(document: ContractDocument) {
  if (!isSupabaseConfigured()) return demo.demoSaveContractDocument(document);
  const { error } = await createAdminClient().from("contract_documents").upsert(document);
  if (error) throw new Error(error.message);
  return document;
}

async function ensureBucket() {
  const storage = createAdminClient().storage;
  const { data } = await storage.getBucket(BUCKET);
  if (data) return;
  const { error } = await storage.createBucket(BUCKET, {
    public: false,
    fileSizeLimit: 5_242_880,
    allowedMimeTypes: ["application/pdf", "image/png"],
  });
  if (error && !/already exists/i.test(error.message)) throw new Error(error.message);
}

async function writeObject(name: string, bytes: Buffer, contentType: string) {
  if (!isSupabaseConfigured()) {
    const file = demoFile(name);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, bytes);
    return;
  }
  await ensureBucket();
  const { error } = await createAdminClient().storage.from(BUCKET).upload(name, bytes, { contentType, upsert: true });
  if (error) throw new Error(error.message);
}

async function readObject(name: string) {
  if (!isSupabaseConfigured()) {
    const file = demoFile(name);
    return existsSync(file) ? readFileSync(file) : null;
  }
  const { data, error } = await createAdminClient().storage.from(BUCKET).download(name);
  if (error || !data) return null;
  return Buffer.from(await data.arrayBuffer());
}

async function writePdf(contractId: string, bytes: Buffer) {
  await writeObject(`${contractId}.pdf`, bytes, "application/pdf");
}

export async function readContractPdf(contractId: string) {
  return readObject(`${contractId}.pdf`);
}

export async function readContractSignature(contractId: string, role: "client" | "freelancer") {
  return readObject(signatureName(contractId, role));
}

/** 서명 이미지는 PDF와 같은 저장소에 둡니다. Supabase에서는 Storage 버킷 contracts입니다. */
export async function saveContractSignature(userId: string, contractId: string, dataUrl: string) {
  const contract = await getContract(userId, contractId);
  if (!contract) throw new Error("계약서를 찾을 수 없습니다.");
  if (contract.status !== "signing") throw new Error("금액 합의 후에 서명할 수 있습니다.");
  const role = contract.client_id === userId ? "client" : contract.freelancer_id === userId ? "freelancer" : null;
  if (!role) throw new Error("서명 권한이 없습니다.");
  if ((role === "client" && contract.client_signed_at) || (role === "freelancer" && contract.freelancer_signed_at)) {
    throw new Error("이미 서명했습니다.");
  }
  const match = /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) throw new Error("서명 이미지가 없습니다. 칸에 서명한 뒤 다시 시도해 주세요.");
  const bytes = Buffer.from(match[1], "base64");
  if (bytes.length < 800 || bytes.length > 300_000) throw new Error("서명 이미지 크기가 올바르지 않습니다.");
  if (bytes.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") throw new Error("서명 이미지 형식이 올바르지 않습니다.");
  await writeObject(signatureName(contractId, role), bytes, "image/png");
}

function fullySigned(contract: ContractParties) {
  return Boolean(contract.client_signed_at && contract.freelancer_signed_at);
}

/** 양측 서명이 끝난 계약의 PDF를 한 번만 만들고, 키가 있으면 해시를 체인에 올립니다. */
export async function ensureContractDocument(userId: string, contractId: string) {
  const contract = await getContract(userId, contractId);
  if (!contract) throw new Error("계약서를 찾을 수 없습니다.");
  if (!fullySigned(contract)) return null;

  const existing = await readDocument(contractId);
  if (existing) return existing;

  const pdf =
    (await readContractPdf(contractId)) ??
    (await renderContractPdf(contract, {
      client: await readContractSignature(contractId, "client"),
      freelancer: await readContractSignature(contractId, "freelancer"),
    }));
  const document: ContractDocument = {
    contract_id: contractId,
    sha256: sha256(pdf),
    byte_size: pdf.length,
    generated_at: new Date().toISOString(),
    chain_id: null,
    chain_name: null,
    anchor_address: null,
    tx_hash: null,
    block_number: null,
    anchored_at: null,
    anchor_status: isChainConfigured() ? "pending" : "skipped",
    anchor_error: isChainConfigured() ? null : "CONTRACT_WALLET_PRIVATE_KEY가 없어 블록체인에는 기록하지 않았습니다.",
  };
  await writePdf(contractId, pdf);
  try {
    await writeDocument(document);
  } catch (error) {
    const raced = await readDocument(contractId);
    if (raced) return raced;
    throw error;
  }
  if (document.anchor_status === "pending") return anchorDocument(document);
  return document;
}

export async function retryContractAnchor(userId: string, contractId: string) {
  const document = await ensureContractDocument(userId, contractId);
  if (!document) throw new Error("양측 서명이 끝난 계약만 기록할 수 있습니다.");
  if (document.anchor_status === "anchored") return document;
  return anchorDocument(document);
}

async function anchorDocument(document: ContractDocument) {
  if (!isChainConfigured()) {
    return writeDocument({
      ...document,
      anchor_status: "skipped",
      anchor_error: "CONTRACT_WALLET_PRIVATE_KEY가 없어 블록체인에는 기록하지 않았습니다.",
    });
  }
  try {
    const anchored = await anchorContractHash(document.sha256);
    return writeDocument({
      ...document,
      ...anchored,
      anchored_at: new Date().toISOString(),
      anchor_status: "anchored",
      anchor_error: null,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "블록체인 기록에 실패했습니다.";
    console.error("[contract-chain]", error);
    return writeDocument({ ...document, anchor_status: "failed", anchor_error: message });
  }
}

export async function getContractDocument(userId: string, contractId: string) {
  const contract = await getContract(userId, contractId);
  if (!contract) return null;
  return readDocument(contractId);
}

export async function verifyContractDocument(userId: string, contractId: string) {
  const document = await getContractDocument(userId, contractId);
  if (!document) return { ok: false, reason: "저장된 계약서가 없습니다." };
  const pdf = await readContractPdf(contractId);
  if (!pdf) return { ok: false, reason: "계약서 파일을 찾을 수 없습니다." };
  const fileHash = sha256(pdf);
  if (fileHash !== document.sha256) return { ok: false, reason: "저장된 파일이 기록된 해시와 다릅니다." };
  if (document.anchor_status !== "anchored" || !document.tx_hash) {
    return { ok: true, reason: "파일 해시는 저장된 값과 같습니다. 블록체인 기록은 아직 없습니다.", chained: false };
  }
  try {
    const chain = await readAnchoredHash(document.tx_hash, document.anchor_address);
    if (!chain.ok) return { ok: false, reason: chain.reason };
    if (chain.sha256 !== document.sha256) return { ok: false, reason: "블록체인에 기록된 해시가 파일과 다릅니다." };
    return { ok: true, reason: "파일과 블록체인 기록이 같습니다.", chained: true };
  } catch (error) {
    console.error("[contract-chain]", error);
    return { ok: false, reason: "블록체인에서 기록을 확인하지 못했습니다." };
  }
}
