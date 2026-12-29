import { ProjectCard } from "@/components/projects/project-card";
import { listBookmarks } from "@/lib/data";
import { getSessionUser } from "@/lib/session";
import { redirect } from "next/navigation";

export default async function BookmarksPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/me/bookmarks");
  const projects = await listBookmarks(user.id);
  return (
    <main className="page">
      <div className="container">
        <h1 className="page-title">내 북마크</h1>
        <div className="project-list">
          {projects.length === 0 ? <p className="muted">북마크한 프로젝트가 없습니다.</p> : null}
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      </div>
    </main>
  );
}
