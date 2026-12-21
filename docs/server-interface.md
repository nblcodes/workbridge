# 서버 인터페이스 명세

모든 변경 작업은 Server Action 또는 Route Handler에서 처리합니다. 화면에서 버튼을 숨기는 것만으로 권한을 보장하지 않습니다.

| 이름 | 입력 | 권한 | 부수 효과 |
| --- | --- | --- | --- |
| `signUpAction` | 이름, 이메일, 비밀번호 | 공개 | 프로필 생성 |
| `signInAction` | 이메일, 비밀번호 | 공개 | 세션 생성 |
| `oauthAction` | Google/Kakao | 공개 | OAuth 시작 |
| `/auth/callback` | `code` | 공개 | 세션 교환 |
| `chooseRoleAction` | 역할 | 로그인 | 역할 저장 |
| `updateProfileAction` | 프로필 필드 | 본인 | 프로필 수정 |
| `createProjectAction` | 프로젝트 3단계 입력 | 의뢰인 | 프로젝트 생성 |
| `updateProjectAction` | 프로젝트 필드 | 소유 의뢰인 | 지원자 있으면 예산/마감 제한 |
| `deleteProjectAction` | 프로젝트 ID | 소유 의뢰인 | 소프트 삭제 |
| `closeProjectAction` | 프로젝트 ID | 소유 의뢰인 | 미처리 지원 일괄 거절, 알림 |
| `applyAction` | 지원서 | 프리랜서 | 중복 지원 방지, 의뢰인 알림 |
| `acceptAction` | 지원 ID, 합의 금액 | 소유 의뢰인 | 타 지원 자동 거절, 계약 생성, 알림 |
| `rejectAction` | 지원 ID | 소유 의뢰인 | 거절 알림 |
| `respondAmountAction` | 계약 ID, 동의 여부 | 해당 프리랜서 | 서명 단계 또는 모집 복귀 |
| `signContractAction` | 계약 ID | 당사자 | 양측 서명 시 결제 준비 |
| `startPaymentAction` / `/api/payments/confirm` | 주문번호, 금액 | 의뢰인 | 서버 금액 검증 후 결제 저장 |
| `deliveryAction` | 계약 ID | 프리랜서 | 납품 요청 알림 |
| `approveAction` | 계약 ID | 의뢰인 | 수수료 10% 차감 정산 |
| `reviewAction` | 별점, 내용, 태그 | 당사자 | 완료 프로젝트만, 1회 |
| `bookmarkAction` | 프로젝트 ID | 프리랜서 | 북마크 토글 |
| `estimateAction` | 설명 | 로그인 | AI 구조 검증 후 저장 |
| `readNotificationAction` | 알림 ID | 본인 | 읽음 처리 후 이동 |

결제 승인 전 서버에 저장된 계약 금액과 요청 금액이 같은지 확인합니다. LLM 키와 PG Secret은 서버에서만 사용합니다.
