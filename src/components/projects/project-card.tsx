import Link from "next/link";
import { PROJECT_STATUS_LABEL, publicRecruitStatus } from "@/lib/constants";
import { daysUntil, formatDate, formatWon } from "@/lib/format";
import type { ProjectListItem } from "@/lib/types";

function remainLabel(days: number) {
  if (days < 0) return "마감";
  if (days >= 14) return `${Math.floor(days / 7)}주 전`;
  if (days >= 7) return "1주 전";
  return `${days}일 전`;
}

function deadlineText(days: number) {
  const label = remainLabel(days);
  return label === "마감" ? "마감" : `마감 ${label}`;
}

function isNew(createdAt: string) {
  return Date.now() - new Date(createdAt).getTime() < 1000 * 60 * 60 * 24 * 3;
}

export function ProjectCard({
  project,
  internal = false,
}: {
  project: ProjectListItem;
  internal?: boolean;
}) {
  const recruit = publicRecruitStatus(project.status);
  const remain = daysUntil(project.recruit_end_at);
  const label = internal ? PROJECT_STATUS_LABEL[project.status] : PROJECT_STATUS_LABEL[recruit];
  const client = project.client_company ?? project.client_name ?? "클라이언트";
  const statusClass = recruit === "recruiting" ? "recruiting-status" : "closed-status";
  const markClass = recruit === "recruiting" ? "recruiting-mark" : "closed-mark";

  return (
    <div className="project-info-box">
      <div className="project-info-box-wrapper">
        <section className="project-organic-info">
          <div className={`project-status-label ${statusClass} mb12`} style={{ justifyContent: "flex-start" }}>
            <div className={`status-mark ${markClass}`}>{label}</div>
            {isNew(project.created_at) ? <div className="status-mark new-mark">NEW</div> : null}
          </div>
          <Link className="subtitle-2-medium project-link" href={`/projects/${project.id}`}>
            <p className="subtitle-1-half-medium mb10">{project.title}</p>
          </Link>
          <div className="project-core-info mb10">
            <p className="budget body-1 text700">
              예상 금액 <span className="body-1-medium">{formatWon(project.budget)}</span>
            </p>
            <span className="info-divider" />
            <p className="term body-1 text700">
              예상 기간<span className="body-1-medium">{project.duration_days}일</span>
            </p>
            <span className="info-divider" />
            <p className="launch-date body-1 text700">
              근무 시작일 <span className="body-1-medium">{formatDate(project.recruit_start_at)}</span>
            </p>
          </div>
          <div className="project-classification-info mb32">
            <p className="project-category-or-role body-2 text700">{project.category}</p>
            <p className="project-level body-2 text700">{project.skills[0] ?? "개발"}</p>
          </div>
          <div className="project-minor-info">
            <div className={`project-status-label ${statusClass}`}>
              <div className="status-mark project-type-mark with-img">
                <img
                  className="project-type-mark-img"
                  src="/wishket/static/renewal/img/project/search/task-based-icon.svg"
                  alt=""
                />
                외주
              </div>
            </div>
            <div className="divider" />
            <div className="project-skills-info">
              {project.skills.slice(0, 4).map((skill) => (
                <span className="body-3 text500" key={skill} style={{ marginRight: 8 }}>
                  {skill}
                </span>
              ))}
            </div>
            <p className="body-3 text300 start-recruitment-data">· 등록일자 {formatDate(project.created_at)}</p>
          </div>
        </section>
        <section className="proposal-and-client-info">
          <div className="proposal-info">
            <p className="info-detail body-2 mb8 text600">
              <img
                src="/wishket/static/renewal/img/project/search/icon-project-features-4.png"
                srcSet="/wishket/static/renewal/img/project/search/icon-project-features-4.png 1x, /wishket/static/renewal/img/project/search/icon-project-features-4@2x.png 2x, /wishket/static/renewal/img/project/search/icon-project-features-4@3x.png 3x"
                alt=""
              />
              <span className="body-2-medium text600">{deadlineText(remain)}</span>
            </p>
            <p className="info-detail body-2 text600">
              <img
                src="/wishket/static/renewal/img/project/search/icon-project-features-3.png"
                srcSet="/wishket/static/renewal/img/project/search/icon-project-features-3.png 1x, /wishket/static/renewal/img/project/search/icon-project-features-3@2x.png 2x, /wishket/static/renewal/img/project/search/icon-project-features-3@3x.png 3x"
                alt=""
              />
              지원자{" "}
              <span className="body-2-medium text600">
                {project.applicant_count > 0 ? `${project.applicant_count}명` : "없음"}
              </span>
            </p>
          </div>
          <div className="minor-info has-value">
            <div className="status-wrap">
              <i className="project-tooltip status-icon interest-status" data-count={project.bookmark_count}>
                <div className="tooltip-container">
                  <p className="subtext body-3 text900">
                    {project.bookmark_count}명의 파트너가 관심 프로젝트로 추가했습니다.
                  </p>
                </div>
                <span className="caption-1 text400">{project.bookmark_count}</span>
              </i>
            </div>
          </div>
          <div className="client-info">
            <div className="profile-box mb12">
              <img className="client-profile-img" src="/wishket/static/img/default_avatar_c.png" alt="" />
              <p className="username body-3-medium">{client}</p>
              <div className="simple-chip client-chip caption-1-medium">클라이언트</div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
