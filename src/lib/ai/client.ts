import "server-only";

import { openai, type OpenAILanguageModelResponsesOptions } from "@ai-sdk/openai";
import { APICallError, NoObjectGeneratedError, NoOutputGeneratedError, RetryError } from "ai";

export function isAiConfigured() {
  return Boolean(process.env.OPENAI_API_KEY?.trim());
}

export function chatModelId() {
  return process.env.OPENAI_MODEL?.trim() || "gpt-5.4-mini";
}

export function chatModel() {
  return openai(chatModelId());
}

export function embeddingModel() {
  return openai.embeddingModel(process.env.OPENAI_EMBEDDING_MODEL?.trim() || "text-embedding-3-small");
}

// 분석 내용을 OpenAI에 보관하지 않습니다. reasoningEffort는 추론 모델이 아니면 무시됩니다.
export const chatOptions = {
  openai: { store: false, reasoningEffort: "low" } satisfies OpenAILanguageModelResponsesOptions,
};

/** 원인은 서버 로그에 남기고, 화면에는 다음 행동을 알 수 있는 문장만 보여 줍니다. */
export function aiErrorMessage(error: unknown) {
  console.error("[ai]", error);
  const cause = RetryError.isInstance(error) ? error.lastError : error;
  if (APICallError.isInstance(cause)) {
    if (cause.statusCode === 401) return "OpenAI API 키가 올바르지 않습니다. OPENAI_API_KEY를 확인해 주세요.";
    if (cause.statusCode === 403 || cause.statusCode === 404) return "이 API 키로 사용할 수 없는 모델입니다. OPENAI_MODEL을 확인해 주세요.";
    if (cause.statusCode === 429) return "OpenAI 사용 한도에 도달했습니다. 잠시 후 다시 시도해 주세요.";
    return "AI 서버가 응답하지 않습니다. 잠시 후 다시 시도해 주세요.";
  }
  if (NoOutputGeneratedError.isInstance(cause) || NoObjectGeneratedError.isInstance(cause)) {
    return "AI 응답 형식이 올바르지 않습니다. 다시 시도해 주세요.";
  }
  if (cause instanceof Error && (cause.name === "TimeoutError" || cause.name === "AbortError")) {
    return "AI 분석이 너무 오래 걸려 중단했습니다. 다시 시도해 주세요.";
  }
  if (cause instanceof AiResultError) return cause.message;
  return "AI 분석에 실패했습니다. 다시 시도해 주세요.";
}

/** 모델 응답이 우리 기준을 벗어났을 때 씁니다. 메시지가 그대로 화면에 보입니다. */
export class AiResultError extends Error {}
