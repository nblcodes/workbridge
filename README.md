# WorkBridge

의뢰인과 프리랜서를 연결하는 외주 매칭 플랫폼 MVP입니다. 화면 구성은 Wishket의 정보 구조를 따르고, 로고와 서비스명은 WorkBridge로 바꿨습니다.

## 실행

```bash
npm install
npm run dev
```

Supabase 환경 변수가 없으면 **로컬 데모 모드**로 동작합니다.

데모 계정:

- 의뢰인: `client@demo.workbridge.kr` / `demo1234`
- 프리랜서: `freelancer@demo.workbridge.kr` / `demo1234`
- 프리랜서: `designer@demo.workbridge.kr` / `demo1234`

## Supabase 연결

1. `.env.example`을 복사해 `.env.local`을 만듭니다.
2. Supabase SQL Editor에서 `supabase/schema.sql`을 실행합니다.
3. Auth Site URL과 Redirect URL에 `http://localhost:3000`, `http://localhost:3000/auth/callback`을 넣습니다.
4. Google/Kakao Provider를 켜면 소셜 로그인을 사용할 수 있습니다. Google/Kakao Client ID와 Secret은 Supabase Dashboard에 넣습니다.
5. 네이버는 `NAVER_CLIENT_ID`, `NAVER_CLIENT_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`를 `.env.local`에 넣거나, Supabase 커스텀 Provider를 만든 뒤 `SUPABASE_NAVER_PROVIDER=custom:naver`를 설정합니다. 네이버 Callback URL은 `http://localhost:3000/auth/callback/naver`입니다.
6. 결제는 토스페이먼츠 테스트 키를 `.env.local`의 `NEXT_TOSS_CLIENT_KEY`, `TOSS_SECRET_KEY`에 넣으면 동작합니다. 주문서형 키(`test_gck_`/`test_gsk_`)와 결제창형 키(`test_ck_`/`test_sk_`)를 섞지 마세요. 키가 없으면 데모 결제로 승인됩니다. 웹훅은 `/api/payments/webhook`으로 받고, 서버가 결제 조회 API로 금액과 상태를 다시 확인합니다.

## AI 기능

`.env.local`의 `OPENAI_API_KEY`에 키를 넣고 서버를 다시 시작하면 AI 단가 분석, 맞춤 추천, 비슷한 프로젝트가 OpenAI로 동작합니다. 키가 없으면 단가 분석은 예시 값을, 추천은 규칙 기반 결과를 보여 줍니다. 모델은 `OPENAI_MODEL`, `OPENAI_EMBEDDING_MODEL`로 바꿀 수 있습니다. 배포할 때는 Vercel 환경 변수에도 넣으세요.

비슷한 프로젝트와 파트너는 단어가 아니라 뜻으로 찾습니다. Supabase에서는 pgvector를 쓰므로 `supabase/schema.sql`을 다시 실행하고 `SUPABASE_SERVICE_ROLE_KEY`를 넣어야 합니다. 이미 등록된 데이터는 첫 AI 검색 때 자동으로 색인됩니다.

## 전자계약서

계약서에는 마우스나 손가락으로 서명합니다. 양측이 서명하면 서명 이미지와 계약서 PDF를 저장합니다. Supabase를 쓰면 파일은 Storage의 비공개 버킷 `contracts`에 두고, DB에는 해시와 기록 상태만 남깁니다. 데모 모드에서는 `.data/contracts`에 저장합니다. 계약 당사자는 계약서 화면에서 PDF를 내려받을 수 있습니다. `CONTRACT_WALLET_PRIVATE_KEY`가 있으면 PDF의 SHA-256 해시를 Base Sepolia에 기록합니다. 테스트넷 ETH가 필요합니다. 키가 없으면 PDF 저장과 다운로드는 되고, 화면에는 기록하지 않았다고 표시됩니다. Supabase를 쓰면 `supabase/schema.sql`을 다시 실행하고 `SUPABASE_SERVICE_ROLE_KEY`가 있어야 합니다.

## 환경 변수

브라우저 공개 값과 서버 전용 값을 분리합니다. Service Role Key, PG Secret, LLM 키는 `NEXT_PUBLIC_`에 넣지 않습니다.

## 주요 경로

- `/` 홈
- `/projects` 프로젝트 찾기
- `/projects/new` 등록
- `/ai-estimate` AI 단가 분석
- `/me/recommendations` AI 맞춤 추천(프리랜서)
- `/contracts` 계약
- `/payments/history` 결제 내역

## 시드 데이터

데모 모드에서는 첫 실행 때 `.data/workbridge.json`에 의뢰인 1명, 프리랜서 2명, 모집 중 프로젝트가 생성됩니다. 파일을 지우면 다시 시드됩니다.

Supabase를 쓰는 경우 `supabase/schema.sql` 전체를 실행하고(이전 버전 DB에도 다시 실행 가능) `.env.local`에 `SUPABASE_SERVICE_ROLE_KEY`를 넣습니다. 이 키가 없으면 결제 확정과 환불이 동작하지 않습니다. 그 뒤 회원가입으로 계정을 만들고, 필요하면 SQL Editor에서 프로필 역할과 샘플 프로젝트를 넣으면 됩니다.

Auth 설정:

- Site URL: `http://localhost:3000` (배포 시 Vercel URL)
- Redirect URL: `http://localhost:3000/auth/callback`
- 네이버 Redirect URL: `http://localhost:3000/auth/callback/naver`
- 이메일 확인은 개발 중에는 꺼 두는 편이 시연에 편합니다.

## 산출물

- ERD: `docs/erd.md`
- 서버 인터페이스: `docs/server-interface.md`
- 스키마: `supabase/schema.sql`
