import { ProjectCard } from "@/components/projects/project-card";
import { similarProjects } from "@/lib/ai/recommend";
import type { ProjectListItem } from "@/lib/types";

export async function SimilarProjects({ project, viewerId }: { project: ProjectListItem; viewerId?: string }) {
  const { source, projects } = await similarProjects(project, viewerId);
  return (
    <>
      <p className="page-sub">
        {source === "openai" ? "AI가 내용이 비슷한 모집 중 프로젝트를 골랐습니다." : "분야와 기술이 비슷한 프로젝트입니다."}
      </p>
      <div className="project-list">
        {projects.length === 0 ? <p className="muted">추천할 프로젝트가 없습니다.</p> : null}
        {projects.map((item) => (
          <ProjectCard key={item.id} project={item} />
        ))}
      </div>
    </>
  );
}
