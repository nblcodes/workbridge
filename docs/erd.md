# WorkBridge ERD

## 엔티티

- `profiles` — `auth.users`와 1:1. 역할은 `client` 또는 `freelancer`
- `projects` — 의뢰인이 등록한 외주 프로젝트. 소프트 삭제(`deleted_at`)
- `applications` — 프리랜서 지원서. `(project_id, freelancer_id)` 유일
- `bookmarks` — 프리랜서 관심 프로젝트
- `notifications` — 인앱 알림과 읽음 상태
- `ai_estimates` — AI 단가 분석 결과
- `contracts` — 합의 금액과 양측 서명
- `payments` — 에스크로 결제와 정산
- `reviews` — 완료 후 상호 평가. 계약당 작성자 1회

## 관계

1. 가입하면 `profiles`가 생성됩니다.
2. 의뢰인이 `projects`를 등록합니다.
3. 프리랜서가 `applications`를 제출합니다.
4. 수락 시 다른 대기 지원은 자동 거절되고 `contracts`가 생성됩니다.
5. 양측 서명 후 `payments`가 준비되고, 결제 완료 시 프로젝트가 작업 중이 됩니다.
6. 납품·완료 승인 후 정산되고 `reviews`를 작성합니다.

## 상태

- 프로젝트: `scheduled`, `recruiting`, `closed`, `contract_pending`, `in_progress`, `delivered`, `completed`, `cancelled`
- 지원: `pending`, `accepted`, `rejected`
- 계약: `negotiating`, `signing`, `signed`, `cancelled`
- 결제: `ready`, `paid`, `paid_out`, `failed`, `refunded`

외부 목록에는 모집 상태만 보이고, 거래 단계 프로젝트는 `모집 마감`으로 표시합니다.

SQL과 RLS는 `supabase/schema.sql`에 있습니다.
