function MockScreen({ compact = false }: { compact?: boolean }) {
  return (
    <div className={compact ? "wb-mock-screen wb-mock-screen-compact" : "wb-mock-screen"}>
      <div className="wb-mock-top">
        <span className="wb-mock-brand">workbridge</span>
        {compact ? null : (
          <span className="wb-mock-nav">
            프로젝트 등록 · 프로젝트 찾기 · 파트너스 찾기
          </span>
        )}
      </div>
      <p className="wb-mock-kicker">IT 아웃소싱을</p>
      <strong className="wb-mock-title">
        WorkBridge에서
        <br />
        빠르고 안전하게
      </strong>
      <p className="wb-mock-desc">프로젝트 등록부터 계약, 정산까지 한곳에서 진행하세요.</p>
      <span className="wb-mock-cta">무료로 프로젝트 등록하기</span>
      {compact ? null : (
        <div className="wb-mock-stats">
          <div>
            <b>프로젝트 등록</b>
            <span>예산과 일정을 정리해 공고를 올립니다</span>
          </div>
          <div>
            <b>파트너 선택</b>
            <span>지원 내용을 비교하고 계약합니다</span>
          </div>
          <div>
            <b>안전한 정산</b>
            <span>결과물 확인 후 대금을 지급합니다</span>
          </div>
        </div>
      )}
    </div>
  );
}

export function IntroProductMock({ variant }: { variant: "desktop" | "mobile" }) {
  return (
    <div className={variant === "mobile" ? "wb-mock wb-mock-mobile" : "wb-mock"} aria-hidden="true">
      <div className="wb-mock-laptop">
        <MockScreen />
      </div>
      <div className="wb-mock-phone">
        <MockScreen compact />
      </div>
    </div>
  );
}
