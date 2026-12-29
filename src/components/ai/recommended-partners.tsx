import Link from "next/link";
import { partnersForProject } from "@/lib/ai/recommend";
import { formatWon } from "@/lib/format";
import type { Project } from "@/lib/types";

export async function RecommendedPartners({ project, applicantIds }: { project: Project; applicantIds: string[] }) {
  const { source, partners } = await partnersForProject(project, applicantIds);
  return (
    <>
      <p className="page-sub">
        {source === "openai" ? "AI가 프로젝트 내용과 프로필이 가까운 파트너를 골랐습니다." : "필요 기술이 겹치는 파트너입니다."}
      </p>
      <div className="project-list">
        {partners.length === 0 ? <p className="muted">추천할 파트너가 없습니다.</p> : null}
        {partners.map(({ profile, skills }) => (
          <article className="panel" key={profile.id}>
            <h2>
              <Link href={`/users/${profile.id}`}>{profile.name ?? "프리랜서"}</Link>
            </h2>
            <p className="muted">
              {[
                profile.category,
                `경력 ${profile.career_years ?? 0}년`,
                profile.hourly_rate ? `시간당 ${formatWon(profile.hourly_rate)}` : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            {profile.bio ? <p>{profile.bio}</p> : null}
            {skills.length ? <p className="muted">겹치는 기술: {skills.join(", ")}</p> : null}
          </article>
        ))}
      </div>
    </>
  );
}
