import Link from "next/link";
import { ConsultSticky } from "@/components/layout/consult-sticky";
import { listFreelancers } from "@/lib/data";
import { avatarTone } from "@/lib/media";

export default async function PartnersPage() {
  const partners = await listFreelancers();
  return (
    <main className="gaia">
        <ConsultSticky />
        <div className="wb-partners">
          <div className="wb-partners-head">
            <h1>
              파트너스 찾기 <small>{partners.length.toLocaleString("ko-KR")}명의 파트너스가 있습니다.</small>
            </h1>
            <form className="wb-partners-search">
              <input name="q" placeholder="파트너 검색" />
              <button type="submit">검색</button>
            </form>
          </div>
          <div className="wb-partners-body">
            <aside className="wb-partners-filter">
              <h2>파트너스 필터</h2>
              <section>
                <h3>파트너 직종</h3>
                <label>
                  <input type="checkbox" defaultChecked /> 개발
                </label>
                <label>
                  <input type="checkbox" defaultChecked /> 디자인
                </label>
                <label>
                  <input type="checkbox" defaultChecked /> 기획
                </label>
              </section>
              <section>
                <h3>선호 프로젝트 형태</h3>
                <label>
                  <input type="checkbox" defaultChecked /> 외주(도급)
                </label>
                <label>
                  <input type="checkbox" defaultChecked /> 기간제(상주)
                </label>
              </section>
            </aside>
            <div className="wb-partners-list">
              {partners.map((partner) => {
                const name = partner.name ?? "파트너";
                return (
                  <article className="wb-partner-card" key={partner.id}>
                    <div className="wb-partner-main">
                      <span className="wb-partner-avatar" style={{ background: avatarTone(name) }}>
                        {name.slice(0, 1)}
                      </span>
                      <div>
                        <div className="wb-partner-meta">
                          <Link href={`/users/${partner.id}`}>{name}</Link>
                          <span>활동가능</span>
                          <span>{partner.category ?? "개발"}</span>
                        </div>
                        <p>{partner.bio ?? "포트폴리오와 경력을 확인해 보세요."}</p>
                        <div className="wb-partner-skills">
                          {partner.skills.map((skill) => (
                            <span key={skill}>{skill}</span>
                          ))}
                        </div>
                      </div>
                    </div>
                    <ul className="wb-partner-stats">
                      <li>경력 {partner.career_years ?? 0}년</li>
                      <li>{partner.category ?? "전문가"}</li>
                      <li>
                        <Link href={`/users/${partner.id}`}>프로필 보기</Link>
                      </li>
                    </ul>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
    </main>
  );
}
