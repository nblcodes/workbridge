import Link from "next/link";

const stats = [
  { value: "12만 +", label: "누적 이용 기업" },
  { value: "16만 +", label: "활동 중인 전문가" },
  { value: "9,600억 +", label: "누적 거래액" },
  { value: "97%", label: "유저 만족도" },
];

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="wb-auth">
      <div className="wb-auth-inner">
        <section className="wb-auth-welcome">
          <Link className="wb-auth-brand" href="/">
            workbridge
          </Link>
          <h1>
            WorkBridge,
            <br />
            국내 최대 IT 매칭 플랫폼
          </h1>
          <div className="wb-auth-stats">
            {stats.map((item) => (
              <div key={item.label}>
                <b>{item.value}</b>
                <span>{item.label}</span>
              </div>
            ))}
          </div>
          <div className="wb-auth-logos" aria-label="WorkBridge를 이용 중인 기업">
            <div className="wb-auth-logos-track">
              <img src="/wishket/media/logos_marquee.png" alt="" />
              <img src="/wishket/media/logos_marquee.png" alt="" />
            </div>
          </div>
          <p>10만+ 기업이 믿고 사용 중인 국내 1위 IT 프로젝트 플랫폼</p>
        </section>
        <section className="wb-auth-form">{children}</section>
      </div>
    </div>
  );
}
