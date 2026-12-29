import "server-only";

import { createPublicClient, createWalletClient, http, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { base, baseSepolia } from "viem/chains";

/** PDF 바이트가 아니라 SHA-256만 올립니다. 앞의 표시로 우리 기록임을 구분합니다. */
const PREFIX = "WB1:";

const NETWORKS = {
  "base-sepolia": {
    chain: baseSepolia,
    name: "Base Sepolia",
    rpc: "https://sepolia.base.org",
    explorer: "https://sepolia.basescan.org",
    testnet: true,
  },
  base: {
    chain: base,
    name: "Base",
    rpc: "https://mainnet.base.org",
    explorer: "https://basescan.org",
    testnet: false,
  },
} as const;

export type ChainNetwork = (typeof NETWORKS)[keyof typeof NETWORKS];

export function chainNetwork(): ChainNetwork {
  const key = process.env.CONTRACT_CHAIN?.trim() || "base-sepolia";
  if (key === "base" || key === "base-sepolia") return NETWORKS[key];
  throw new Error("CONTRACT_CHAIN은 base-sepolia 또는 base만 사용할 수 있습니다.");
}

function privateKey(): Hex | null {
  const raw = process.env.CONTRACT_WALLET_PRIVATE_KEY?.trim();
  if (!raw) return null;
  const hex = (raw.startsWith("0x") ? raw : `0x${raw}`) as Hex;
  if (!/^0x[0-9a-fA-F]{64}$/.test(hex)) throw new Error("CONTRACT_WALLET_PRIVATE_KEY 형식이 올바르지 않습니다.");
  return hex;
}

export function isChainConfigured() {
  try {
    return Boolean(privateKey());
  } catch {
    return false;
  }
}

function rpcUrl(network: ChainNetwork) {
  return process.env.CONTRACT_RPC_URL?.trim() || network.rpc;
}

export function explorerTxUrl(txHash: string, chainId: number | null) {
  const network = Object.values(NETWORKS).find((item) => item.chain.id === chainId) ?? chainNetwork();
  return `${network.explorer}/tx/${txHash}`;
}

function payload(sha256: string) {
  return `${PREFIX}${sha256}`;
}

function toHex(text: string): Hex {
  return `0x${Buffer.from(text, "utf8").toString("hex")}`;
}

let queue: Promise<unknown> = Promise.resolve();

/** 같은 지갑의 트랜잭션이 겹치지 않도록 한 줄로 보냅니다. */
export function anchorContractHash(sha256: string) {
  const run = queue.then(() => sendHash(sha256), () => sendHash(sha256));
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

async function sendHash(sha256: string) {
  const key = privateKey();
  if (!key) throw new Error("CONTRACT_WALLET_PRIVATE_KEY가 없습니다.");
  const network = chainNetwork();
  const account = privateKeyToAccount(key);
  const transport = http(rpcUrl(network));
  const wallet = createWalletClient({ account, chain: network.chain, transport });
  const publicClient = createPublicClient({ chain: network.chain, transport });
  const balance = await publicClient.getBalance({ address: account.address });
  if (balance === BigInt(0)) {
    throw new Error(
      network.testnet
        ? "기록용 지갑에 Base Sepolia ETH가 없습니다. 테스트 ETH를 받은 뒤 다시 시도해 주세요."
        : "기록용 지갑에 Base ETH가 없습니다.",
    );
  }
  const hash = await wallet.sendTransaction({
    account,
    chain: network.chain,
    to: account.address,
    value: BigInt(0),
    data: toHex(payload(sha256)),
  });
  const receipt = await publicClient.waitForTransactionReceipt({ hash, timeout: 90_000 });
  if (receipt.status !== "success") throw new Error("블록체인 기록이 실패했습니다.");
  return {
    chain_id: network.chain.id,
    chain_name: network.name,
    anchor_address: account.address,
    tx_hash: hash,
    block_number: Number(receipt.blockNumber),
  };
}

export async function readAnchoredHash(txHash: string, expectedAddress: string | null) {
  const network = chainNetwork();
  const publicClient = createPublicClient({ chain: network.chain, transport: http(rpcUrl(network)) });
  const tx = await publicClient.getTransaction({ hash: txHash as Hex });
  if (expectedAddress && tx.from.toLowerCase() !== expectedAddress.toLowerCase()) {
    return { ok: false as const, reason: "기록한 지갑이 저장된 주소와 다릅니다." };
  }
  const text = Buffer.from(tx.input.slice(2), "hex").toString("utf8");
  if (!text.startsWith(PREFIX)) return { ok: false as const, reason: "트랜잭션에 계약서 해시가 없습니다." };
  return { ok: true as const, sha256: text.slice(PREFIX.length), blockNumber: tx.blockNumber ? Number(tx.blockNumber) : null };
}
