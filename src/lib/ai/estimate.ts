import "server-only";

import { openai } from "@ai-sdk/openai";
import { generateText, Output } from "ai";
import { z } from "zod";
import type { AiEstimateItem } from "@/lib/types";

export const estimateSchema = z.object({
  items: z
    .array(
      z.object({
        name: z.string().min(1),
        description: z.string().min(1),
        amount: z.number().int().positive(),
        rationale: z.string().min(1),
      }),
    )
    .min(1),
  total_amount: z.number().int().positive(),
});

export async function generateEstimate(prompt: string): Promise<{
  items: AiEstimateItem[];
  total_amount: number;
}> {
  if (!process.env.OPENAI_API_KEY) {
    return fallbackEstimate(prompt);
  }

  const { output } = await generateText({
    model: openai("gpt-4o-mini"),
    output: Output.object({ schema: estimateSchema }),
    instructions:
      "당신은 한국 IT 외주 단가 분석가입니다. 프로젝트 설명을 단위 기능으로 나누고, 각 기능의 예상 단가(원)와 산정 근거를 제시하세요. total_amount는 items.amount의 합과 같아야 합니다.",
    prompt,
  });

  const parsed = estimateSchema.safeParse(output);
  if (!parsed.success) {
    throw new Error("AI 응답 형식이 올바르지 않습니다. 다시 시도해 주세요.");
  }
  const sum = parsed.data.items.reduce((acc, item) => acc + item.amount, 0);
  if (sum !== parsed.data.total_amount) {
    return { items: parsed.data.items, total_amount: sum };
  }
  return parsed.data;
}

function fallbackEstimate(prompt: string) {
  const text = prompt.toLowerCase();
  const items: AiEstimateItem[] = [
    {
      name: "요구사항 정리 및 IA",
      description: "핵심 화면과 사용자 흐름을 정리합니다.",
      amount: 800000,
      rationale: "기획 산출물과 화면 목록 기준의 기본 공수입니다.",
    },
    {
      name: "UI 디자인",
      description: "주요 화면 디자인과 컴포넌트 정리.",
      amount: 1500000,
      rationale: "반응형 웹 기준의 디자인 공수입니다.",
    },
    {
      name: "프론트엔드 구현",
      description: "목록, 상세, 폼, 상태 화면 구현.",
      amount: 2800000,
      rationale: "일반 웹 서비스 화면 구현 단가입니다.",
    },
    {
      name: "백엔드 및 데이터",
      description: "인증, 데이터 저장, 권한 처리.",
      amount: 2600000,
      rationale: "회원/권한/CRUD 기준의 서버 공수입니다.",
    },
  ];

  if (text.includes("결제") || text.includes("페이")) {
    items.push({
      name: "결제 연동",
      description: "PG 결제 요청, 승인, 내역 저장.",
      amount: 1800000,
      rationale: "테스트 결제와 금액 검증을 포함한 연동 공수입니다.",
    });
  }
  if (text.includes("ai") || text.includes("챗봇") || text.includes("추천")) {
    items.push({
      name: "AI 기능",
      description: "프롬프트 구성과 구조화된 응답 처리.",
      amount: 2200000,
      rationale: "LLM 연동과 결과 검증 화면을 포함한 단가입니다.",
    });
  }
  if (text.includes("앱") || text.includes("android") || text.includes("ios")) {
    items.push({
      name: "모바일 앱",
      description: "모바일 클라이언트 화면과 API 연동.",
      amount: 3200000,
      rationale: "하이브리드 또는 네이티브 앱 기본 공수입니다.",
    });
  }

  return {
    items,
    total_amount: items.reduce((sum, item) => sum + item.amount, 0),
  };
}
