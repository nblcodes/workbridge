import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ProjectCard } from "@/components/projects/project-card";
import { recommendForFreelancer } from "@/lib/ai/recommend";
import { isFreelancerProfileComplete } from "@/lib/data";
import { getSessionUser } from "@/lib/session";
import type { SessionUser } from "@/lib/types";

export const maxDuration = 60;

export default async function RecommendationsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/me/recommendations");
  if (user.profile.role !== "freelancer") redirect("/projects");
  if (!isFreelancerProfileComplete(user.profile)) redirect("/me/profile?next=/me/recommendations");
  return (
    <main className="page">
      <div className="container">
        <h1 className="page-title">AI 맞춤 추천</h1>
        <p className="page-sub">
          내 프로필의 기술, 경력, 단가를 바탕으로 모집 중인 프로젝트를 골라 드립니다. <Link href="/me/profile">프로필 수정</Link>
        </p>
        <Suspense
          fallback={
            <p className="panel ai-progress" role="status">
              AI가 모집 중인 프로젝트를 살펴보고 있습니다. 최대 1분 정도 걸릴 수 있습니다.
            </p>
          }
        >
          <Recommendations user={user} />
        </Suspense>
      </div>
    </main>
  );
}

async function Recommendations({ user }: { user: SessionUser }) {
  const { source, error, items } = await recommendForFreelancer(user);
  return (
    <>
      {error ? <p className="error">{error} 대신 기술이 겹치는 프로젝트를 보여 드립니다.</p> : null}
      {source === "rule" && !error ? <p className="notice">OpenAI 키가 없어 기술이 겹치는 순서로 보여 드립니다.</p> : null}
      {items.length === 0 ? (
        <p className="panel">
          지금은 프로필에 맞는 모집 중 프로젝트가 없습니다. <Link href="/projects">전체 프로젝트 보기</Link>
        </p>
      ) : null}
      <div className="project-list">
        {items.map(({ project, score, reason, caution }) => (
          <section className="ai-recommendation" key={project.id}>
            <div className="ai-reason">
              {score !== null ? <b>적합도 {score}</b> : null}
              <p>{reason}</p>
              {caution ? <p className="muted">확인할 점: {caution}</p> : null}
            </div>
            <ProjectCard project={project} />
          </section>
        ))}
      </div>
    </>
  );
}
