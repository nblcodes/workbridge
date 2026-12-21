export const CATEGORIES = [
  "IT 서비스",
  "업무 시스템",
  "웹사이트",
  "AI",
  "커머스",
  "클라우드",
  "컨설팅",
  "유지보수",
] as const;

export const SKILL_OPTIONS = [
  "JavaScript",
  "TypeScript",
  "React",
  "Next.js",
  "Vue",
  "Node.js",
  "Python",
  "Java",
  "Kotlin",
  "Swift",
  "SQL",
  "AWS",
  "Figma",
  "Flutter",
  "AI",
] as const;

export const BUSINESS_FIELDS = [
  "IT/소프트웨어",
  "커머스",
  "금융",
  "교육",
  "헬스케어",
  "제조",
  "마케팅",
  "기타",
] as const;

export const FREELANCER_CATEGORIES = [
  "웹 개발",
  "앱 개발",
  "디자인",
  "기획",
  "AI/데이터",
  "마케팅",
] as const;

export const CLIENT_REVIEW_TAGS = ["책임감", "소통", "기술력", "일정준수", "결과품질"] as const;
export const FREELANCER_REVIEW_TAGS = [
  "명확한 요구사항",
  "신속한 피드백",
  "합리적 일정",
  "원활한 소통",
  "정확한 정산",
] as const;

export const PAGE_SIZE = 10;
export const PLATFORM_FEE_RATE = 0.1;

export const PROJECT_STATUS_LABEL: Record<string, string> = {
  scheduled: "모집 예정",
  recruiting: "모집 중",
  closed: "모집 마감",
  contract_pending: "계약 대기",
  in_progress: "작업 중",
  delivered: "납품 요청",
  completed: "완료",
  cancelled: "취소",
};

export const APPLICATION_STATUS_LABEL: Record<string, string> = {
  pending: "검토중",
  accepted: "수락",
  rejected: "거절",
};

export const CONTRACT_STATUS_LABEL: Record<string, string> = {
  negotiating: "금액 합의 중",
  signing: "서명 대기",
  signed: "계약 체결",
  cancelled: "계약 취소",
};

export const PAYMENT_STATUS_LABEL: Record<string, string> = {
  ready: "결제 대기",
  paid: "에스크로 보관",
  paid_out: "정산 완료",
  failed: "결제 실패",
  refunded: "환불",
};

export const PUBLIC_RECRUIT_STATUSES = ["scheduled", "recruiting", "closed"] as const;

export function publicRecruitStatus(status: string): "scheduled" | "recruiting" | "closed" {
  if (status === "scheduled" || status === "recruiting") return status;
  return "closed";
}
