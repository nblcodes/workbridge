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
4. Google/Kakao Provider를 켜면 소셜 로그인을 사용할 수 있습니다.

## 환경 변수

브라우저 공개 값과 서버 전용 값을 분리합니다. Service Role Key, PG Secret, LLM 키는 `NEXT_PUBLIC_`에 넣지 않습니다.

## 주요 경로

- `/` 홈
- `/projects` 프로젝트 찾기
- `/projects/new` 등록
- `/ai-estimate` AI 단가 분석
- `/contracts` 계약
- `/payments/history` 결제 내역

## 시드 데이터

데모 모드에서는 첫 실행 때 `.data/workbridge.json`에 의뢰인 1명, 프리랜서 2명, 모집 중 프로젝트가 생성됩니다. 파일을 지우면 다시 시드됩니다.

Supabase를 쓰는 경우 `supabase/schema.sql` 실행 후 회원가입으로 계정을 만들고, 필요하면 SQL Editor에서 프로필 역할과 샘플 프로젝트를 넣으면 됩니다.

Auth 설정:

- Site URL: `http://localhost:3000` (배포 시 Vercel URL)
- Redirect URL: `http://localhost:3000/auth/callback`
- 이메일 확인은 개발 중에는 꺼 두는 편이 시연에 편합니다.

## 산출물

- ERD: `docs/erd.md`
- 서버 인터페이스: `docs/server-interface.md`
- 스키마: `supabase/schema.sql`
