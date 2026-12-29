import { ProjectCard } from "@/components/projects/project-card";
import { myProjects } from "@/lib/data";
import { getSessionUser } from "@/lib/session";
import { redirect } from "next/navigation";

export default async function MyProjectsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/me/projects");
  const projects = await myProjects(user.id);
  return (
    <main className="page">
      <div className="container">
        <h1 className="page-title">내 프로젝트</h1>
        <div className="project-list">
          {projects.length === 0 ? <p className="muted">등록한 프로젝트가 없습니다.</p> : null}
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} internal />
          ))}
        </div>
      </div>
    </main>
  );
}
