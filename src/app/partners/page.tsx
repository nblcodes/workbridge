import Link from "next/link";
import { ConsultSticky } from "@/components/layout/consult-sticky";
import { FREELANCER_CATEGORIES, SKILL_OPTIONS } from "@/lib/constants";
import { listFreelancers } from "@/lib/data";
import { avatarTone } from "@/lib/media";

export default async function PartnersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; skill?: string }>;
}) {
  const params = await searchParams;
  const partners = await listFreelancers({
    q: params.q,
    category: params.category,
    skill: params.skill,
  });
  const queryWith = (patch: Record<string, string | undefined>) => {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries({ ...params, ...patch })) {
      if (value) query.set(key, value);
    }
    const text = query.toString();
    return text ? `/partners?${text}` : "/partners";
  };

  return (
    <main className="gaia">
      <ConsultSticky />
      <div className="wb-partners">
        <div className="wb-partners-head">
          <h1>
            파트너스 찾기 <small>{partners.length.toLocaleString("ko-KR")}명의 파트너스가 있습니다.</small>
          </h1>
          <form className="wb-partners-search">
            <input name="q" defaultValue={params.q} placeholder="파트너 검색" />
            {params.category ? <input type="hidden" name="category" value={params.category} /> : null}
            {params.skill ? <input type="hidden" name="skill" value={params.skill} /> : null}
            <button type="submit">검색</button>
          </form>
        </div>
        <div className="wb-partners-body">
          <aside className="wb-partners-filter">
            <h2>파트너스 필터</h2>
            <section>
              <h3>활동 카테고리</h3>
              <Link href={queryWith({ category: undefined })}>전체</Link>
              {FREELANCER_CATEGORIES.map((item) => (
                <Link key={item} href={queryWith({ category: params.category === item ? undefined : item })}>
                  {params.category === item ? "✓ " : ""}
                  {item}
                </Link>
              ))}
            </section>
            <section>
              <h3>기술 스택</h3>
              <Link href={queryWith({ skill: undefined })}>전체</Link>
              {SKILL_OPTIONS.map((item) => (
                <Link key={item} href={queryWith({ skill: params.skill === item ? undefined : item })}>
                  {params.skill === item ? "✓ " : ""}
                  {item}
                </Link>
              ))}
            </section>
          </aside>
          <div className="wb-partners-list">
            {partners.length === 0 ? <p className="muted">조건에 맞는 파트너가 없습니다.</p> : null}
            {partners.map((partner) => {
              const name = partner.name ?? "파트너";
              return (
                <article className="wb-partner-card" key={partner.id}>
                  <div className="wb-partner-main">
                    {partner.avatar_url ? (
                      <img className="wb-partner-avatar" src={partner.avatar_url} alt="" />
                    ) : (
                      <span className="wb-partner-avatar" style={{ background: avatarTone(name) }}>
                        {name.slice(0, 1)}
                      </span>
                    )}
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
