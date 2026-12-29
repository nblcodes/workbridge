// 서버(UTC)와 브라우저의 시간대가 달라도 같은 날짜가 나오도록 고정합니다.
const TIME_ZONE = "Asia/Seoul";

export function formatWon(value: number) {
  return `${value.toLocaleString("ko-KR")}원`;
}

export function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("ko-KR", { timeZone: TIME_ZONE });
}

export function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("ko-KR", { timeZone: TIME_ZONE });
}

/** 한국 시간 기준 YYYY-MM-DD. date input의 값으로 씁니다. */
export function toDateInput(value: string | number | Date) {
  return new Date(new Date(value).getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function daysUntil(value: string) {
  const end = new Date(value).getTime();
  const now = Date.now();
  return Math.ceil((end - now) / (1000 * 60 * 60 * 24));
}

export function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}
