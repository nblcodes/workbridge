# WorkBridge ERD

## 다이어그램

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : "1:1"
  PROFILES ||--o{ PROJECTS : "client_id"
  PROJECTS ||--o{ APPLICATIONS : "project_id"
  PROFILES ||--o{ APPLICATIONS : "freelancer_id"
  PROFILES ||--o{ BOOKMARKS : "user_id"
  PROJECTS ||--o{ BOOKMARKS : "project_id"
  PROFILES ||--o{ NOTIFICATIONS : "user_id"
  PROJECTS ||--o{ CONTRACTS : "project_id"
  APPLICATIONS ||--o| CONTRACTS : "application_id"
  PROFILES ||--o{ CONTRACTS : "client_id"
  PROFILES ||--o{ CONTRACTS : "freelancer_id"
  CONTRACTS ||--o| PAYMENTS : "contract_id"
  CONTRACTS ||--o| CONTRACT_DOCUMENTS : "contract_id"
  PROFILES ||--o{ PAYMENTS : "payer_id"
  CONTRACTS ||--o{ REVIEWS : "contract_id"
  PROFILES ||--o{ REVIEWS : "reviewer_id"
  PROFILES ||--o{ REVIEWS : "reviewee_id"
  PROFILES ||--o{ AI_ESTIMATES : "user_id"
  PROJECTS |o--o{ AI_ESTIMATES : "project_id (nullable)"
  PROJECTS ||--o| PROJECT_EMBEDDINGS : "project_id"
  PROFILES ||--o| PROFILE_EMBEDDINGS : "profile_id"

  AUTH_USERS {
    uuid id PK
  }
  PROFILES {
    uuid id PK
    text role
    text_array skills
  }
  PROJECTS {
    uuid id PK
    uuid client_id FK
    text status
    timestamptz deleted_at
  }
  APPLICATIONS {
    uuid id PK
    uuid project_id FK
    uuid freelancer_id FK
    text status
  }
  BOOKMARKS {
    uuid user_id PK, FK
    uuid project_id PK, FK
  }
  CONTRACTS {
    uuid id PK
    uuid project_id FK
    uuid application_id FK, UK
    uuid client_id FK
    uuid freelancer_id FK
    bigint amount
    text status
  }
  CONTRACT_DOCUMENTS {
    uuid contract_id PK, FK
    text sha256
    text anchor_status
    text tx_hash
  }
  PAYMENTS {
    uuid id PK
    uuid contract_id FK, UK
    uuid payer_id FK
    bigint amount FK
    text order_id UK
    text payment_key UK
    text status
  }
  REVIEWS {
    uuid id PK
    uuid contract_id FK
    uuid project_id FK
    uuid reviewer_id FK
    uuid reviewee_id FK
  }
  NOTIFICATIONS {
    uuid id PK
    uuid user_id FK
  }
  AI_ESTIMATES {
    uuid id PK
    uuid user_id FK
    uuid project_id FK
    jsonb items
    bigint total_amount
    jsonb details
  }
  PROJECT_EMBEDDINGS {
    uuid project_id PK, FK
    text model
    vector_512 embedding
  }
  PROFILE_EMBEDDINGS {
    uuid profile_id PK, FK
    text model
    vector_512 embedding
  }
```

## 카디널리티

| 관계 | 카디널리티 | 제약 |
| --- | --- | --- |
| `auth.users` → `profiles` | 1:1 | `profiles.id` PK/FK |
| `profiles` → `projects` | 1:N | `projects.client_id` |
| `projects` ↔ `profiles` | N:M | `applications`. 진행 중(`pending`/`accepted`) 지원만 `(project_id, freelancer_id)` 유일. 거절 후 재지원 가능 |
| `profiles` ↔ `projects` | N:M | `bookmarks` 복합 PK `(user_id, project_id)` |
| `applications` → `contracts` | 1:0..1 | `contracts.application_id` unique |
| `projects` → `contracts` | 1:N | 취소된 계약은 여러 건 가능. 진행 중(`negotiating`/`signing`/`signed`) 계약은 프로젝트당 1건 |
| `contracts` → `payments` | 1:0..1 | `payments.contract_id` unique |
| `contracts` → `contract_documents` | 1:0..1 | PK가 곧 FK. 양측 서명 후 만든 PDF의 해시와 체인 기록 |
| `contracts` → `reviews` | 1:0..2 | `(contract_id, reviewer_id)` unique |
| `profiles` → `notifications` | 1:N | `notifications.user_id` |
| `profiles` → `ai_estimates` | 1:N | `ai_estimates.user_id` |
| `projects` → `project_embeddings` | 1:0..1 | PK가 곧 FK. 원본에서 다시 만들 수 있는 검색용 데이터 |
| `profiles` → `profile_embeddings` | 1:0..1 | PK가 곧 FK. 프리랜서만 |

## 무결성

중복 저장한 키는 복합 FK로 원본과 묶었습니다. 트리거와 달리 우회할 수 없고 동시 실행에도 안전합니다.

| 복합 FK | 보장하는 것 |
| --- | --- |
| `contracts(project_id, client_id)` → `projects(id, client_id)` | 계약의 의뢰인은 프로젝트 소유자 |
| `contracts(application_id, project_id, freelancer_id)` → `applications(id, project_id, freelancer_id)` | 계약의 프리랜서는 그 프로젝트의 지원자 |
| `payments(contract_id, payer_id, amount)` → `contracts(id, client_id, amount)` | 결제자와 금액이 계약과 같음. 결제가 생기면 계약 금액도 고정 |
| `reviews(contract_id, project_id)` → `contracts(id, project_id)` | 리뷰의 프로젝트는 계약의 프로젝트 |

- `*_state_check`는 상태와 컬럼이 맞는지 검사합니다. 예: `signed`면 양측 서명 시각이, `paid`면 결제 시각과 `payment_key`가 있어야 합니다.
- `fee_amount + payout_amount = amount`
- 거래 데이터의 FK는 `ON DELETE RESTRICT`입니다. 거래 이력이 있는 사용자는 물리 삭제할 수 없습니다.
- 트리거는 FK/CHECK로 표현할 수 없는 규칙에만 씁니다: 이력이 있는 사용자의 역할 변경 금지, 지원자가 있는 프로젝트의 예산/마감일 변경 금지, 완료된 계약의 당사자끼리만 리뷰.

## 쓰기 권한

| 대상 | 방법 |
| --- | --- |
| 지원, 수락/거절, 협상, 서명, 납품, 완료 승인, 리뷰, 프로젝트 마감/취소/삭제 | 로그인 사용자가 RPC 호출. 함수가 본인과 상태를 확인 |
| 결제 확정, 환불 | `confirm_payment`, `refund_payment`. `service_role`만 실행 가능 |
| 계약서 PDF 기록 | `contract_documents`와 Storage `contracts`. 서버(`service_role`)만 쓰고, 당사자는 조회만 |
| 알림 생성 | RPC 내부에서만. 사용자는 `read_at`만 수정 |
| 프로젝트 등록/수정, 프로필 수정, 북마크, AI 분석 저장 | 테이블 직접 쓰기 + RLS + 컬럼 단위 GRANT |

`profiles.email`은 API 역할에 조회 권한이 없습니다. 그래서 `profiles`는 `select("*")` 대신 컬럼을 지정해 읽습니다.

## 인덱스

- 모든 FK는 선두 컬럼이 맞는 인덱스를 가집니다.
- 목록: `projects`의 최신순, 상태+최신순, 카테고리+최신순, 마감일, 예산. 삭제되지 않은 행만 담은 부분 인덱스
- 모집 상태 자동 전환: 대상 행만 담은 부분 인덱스 2개
- 기술 스택: `projects.skills`, `profiles.skills` GIN
- 유일성: 진행 중 지원(프로젝트+프리랜서), 살아 있는 계약(프로젝트), `payments.payment_key`
- 임베딩: 벡터 인덱스(HNSW)를 두지 않고 전체를 정확히 비교합니다. 모집 중 같은 조건을 걸어도 결과가 빠지지 않습니다. 수만 건을 넘으면 HNSW를 검토합니다.
- 다른 인덱스의 앞부분과 겹치거나 선택도가 낮은 인덱스는 두지 않습니다.

공개 목록의 지원자 수와 북마크 수는 `project_list_stats()`가 집계합니다. 재지원한 사람은 한 명으로 셉니다.
## 상태

- 프로젝트: `scheduled`, `recruiting`, `closed`, `contract_pending`, `in_progress`, `delivered`, `completed`, `cancelled`
- 지원: `pending`, `accepted`, `rejected`
- 계약: `negotiating`, `signing`, `signed`, `cancelled`
- 결제: `ready`, `paid`, `paid_out`, `failed`, `refunded`

외부 목록에는 모집 상태만 보이고, 거래 단계 프로젝트는 `모집 마감`으로 표시합니다.

SQL과 RLS는 `supabase/schema.sql`에 있습니다.
