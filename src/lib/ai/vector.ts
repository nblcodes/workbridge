import "server-only";

import { cosineSimilarity, embedMany } from "ai";
import { unstable_cache } from "next/cache";
import { after } from "next/server";
import { aiErrorMessage, embeddingModel, isAiConfigured } from "@/lib/ai/client";
import { isSupabaseConfigured } from "@/lib/config";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Profile, Project } from "@/lib/types";

/** supabase/schema.sql의 vector(512)와 같아야 합니다. */
const DIMENSIONS = 512;
const BATCH = 100;
const MAX_BATCHES = 5;

export type Match = { id: string; similarity: number };
export type ProjectSource = Pick<Project, "id" | "title" | "category" | "skills" | "description">;
export type FreelancerSource = Pick<Profile, "id" | "category" | "skills" | "career_years" | "bio">;

// 두 함수의 형식은 schema.sql의 project_search_text/profile_search_text와 맞춥니다.
export function projectText(project: Omit<ProjectSource, "id">) {
  return `${project.title}\n분야: ${project.category}\n기술: ${project.skills.join(", ")}\n${project.description.slice(0, 1500)}`;
}

/** 이름과 이메일은 넣지 않습니다. */
export function freelancerText(profile: Omit<FreelancerSource, "id">) {
  return `분야: ${profile.category ?? ""}\n기술: ${profile.skills.join(", ")}\n경력: ${profile.career_years ?? 0}년\n${(profile.bio ?? "").slice(0, 1500)}`;
}

/** pgvector는 service_role RPC로만 씁니다. 데모 모드이거나 키가 없으면 메모리에서 비교합니다. */
function hasVectorStore() {
  return isSupabaseConfigured() && Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
}

async function embed(texts: string[]) {
  const { embeddings } = await embedMany({
    model: embeddingModel(),
    values: texts,
    providerOptions: { openai: { dimensions: DIMENSIONS } },
    maxRetries: 1,
    abortSignal: AbortSignal.timeout(15_000),
  });
  return embeddings;
}

// 입력 문장이 캐시 키입니다. 같은 검색어나 내용이 그대로인 목록은 다시 계산하지 않습니다.
const embedCached = unstable_cache((texts: string[], _model: string) => embed(texts), [`embeddings-${DIMENSIONS}`], {
  revalidate: 60 * 60 * 24 * 7,
});

async function embedQuery(query: string) {
  const [vector] = await embedCached([query.slice(0, 4000)], embeddingModel().modelId);
  return vector;
}

async function rpc<T>(name: string, params: Record<string, unknown>) {
  const { data, error } = await createAdminClient().rpc(name, params);
  if (error) throw new Error(`${name}: ${error.message}`);
  return data as T;
}

type Pending = { kind: "project" | "profile"; id: string; content: string; content_hash: string };

async function fillEmbeddings() {
  const model = embeddingModel().modelId;
  for (let round = 0; round < MAX_BATCHES; round++) {
    const rows = await rpc<Pending[]>("pending_embeddings", { p_model: model, p_limit: BATCH });
    if (!rows.length) return;
    const vectors = await embed(rows.map((row) => row.content));
    await rpc("save_embeddings", {
      p_model: model,
      p_rows: rows.map(({ kind, id, content_hash }, index) => ({ kind, id, content_hash, embedding: vectors[index] })),
    });
    if (rows.length < BATCH) return;
  }
}

let filling: Promise<void> | null = null;

/** 새로 등록되거나 내용이 바뀐 행의 임베딩을 채웁니다. 한 번에 최대 500건이고 나머지는 다음 호출이 이어서 처리합니다. */
export function syncEmbeddings() {
  if (!isAiConfigured() || !hasVectorStore()) return Promise.resolve();
  filling ??= fillEmbeddings().finally(() => {
    filling = null;
  });
  return filling;
}

/** 저장 직후 응답을 늦추지 않고 임베딩을 만듭니다. 실패해도 다음 검색 때 다시 시도합니다. */
export function syncEmbeddingsLater() {
  after(() => syncEmbeddings().catch(aiErrorMessage));
}

async function rankInMemory(query: string, rows: { id: string; text: string }[], limit: number): Promise<Match[]> {
  if (!rows.length) return [];
  const [target, vectors] = await Promise.all([
    embedQuery(query),
    embedCached(rows.map((row) => row.text), embeddingModel().modelId),
  ]);
  return rows
    .map((row, index) => ({ id: row.id, similarity: cosineSimilarity(target, vectors[index]) }))
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, limit);
}

/** pool은 pgvector를 쓸 수 없을 때만 호출됩니다. */
export async function rankProjects(
  query: string,
  options: { limit: number; recruitingOnly?: boolean; excludeId?: string | null; pool: () => Promise<ProjectSource[]> },
): Promise<Match[]> {
  const { limit, recruitingOnly = false, excludeId = null, pool } = options;
  if (!hasVectorStore()) {
    const rows = (await pool()).filter((item) => item.id !== excludeId);
    return rankInMemory(query, rows.map((item) => ({ id: item.id, text: projectText(item) })), limit);
  }
  const [vector] = await Promise.all([embedQuery(query), syncEmbeddings()]);
  return rpc<Match[]>("match_projects", {
    p_model: embeddingModel().modelId,
    p_embedding: JSON.stringify(vector),
    p_limit: limit,
    p_recruiting_only: recruitingOnly,
    p_exclude_id: excludeId,
  });
}

export async function rankFreelancers(
  query: string,
  options: { limit: number; pool: () => Promise<FreelancerSource[]> },
): Promise<Match[]> {
  if (!hasVectorStore()) {
    return rankInMemory(query, (await options.pool()).map((item) => ({ id: item.id, text: freelancerText(item) })), options.limit);
  }
  const [vector] = await Promise.all([embedQuery(query), syncEmbeddings()]);
  return rpc<Match[]>("match_freelancers", {
    p_model: embeddingModel().modelId,
    p_embedding: JSON.stringify(vector),
    p_limit: options.limit,
  });
}
