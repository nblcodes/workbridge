import Link from "next/link";
import { AutoSubmitSelect } from "@/components/forms/auto-submit-select";
import { ConsultSticky } from "@/components/layout/consult-sticky";
import { ProjectCard } from "@/components/projects/project-card";
import { CATEGORIES, SKILL_OPTIONS } from "@/lib/constants";
import { listProjects } from "@/lib/data";
import { getSessionUser } from "@/lib/session";
import type { RecruitStatus } from "@/lib/types";

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const user = await getSessionUser();
  const isFreelancer = user?.profile.role === "freelancer";
  const page = Number(params.page ?? 1);
  const recruit = (params.recruit as RecruitStatus | "all" | undefined) ?? "all";
  const result = await listProjects(
    {
      q: params.q,
      searchType: (params.search_type as "all" | "title" | "skill" | "description" | undefined) ?? "all",
      category: params.category,
      skill: params.skill,
      budgetMin: params.budgetMin ? Number(params.budgetMin) : undefined,
      budgetMax: params.budgetMax ? Number(params.budgetMax) : undefined,
      deadline: params.deadline,
      recruit,
      sort: (params.sort as "latest" | "deadline" | "budget" | undefined) ?? "latest",
      page,
    },
    user?.id,
  );
  const pages = Math.max(1, Math.ceil(result.total / result.pageSize));
  const queryWith = (patch: Record<string, string | undefined>) => {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries({ ...params, ...patch })) {
      if (value && key !== "page") query.set(key, value);
    }
    if (patch.page) query.set("page", patch.page);
    const text = query.toString();
    return text ? `/projects?${text}` : "/projects";
  };

  return (
    <main className="gaia">
        <ConsultSticky />
        <div className="container project-list-view">
          <form id="searchProjectListForm">
            <input type="hidden" name="category" value={params.category ?? ""} />
            <div className="search-header">
              <div className="page-title subtitle-1-medium">프로젝트 찾기</div>
              <div className="text-search-box" id="inner_text_search_box">
                <select className="wishket-select theme-wishket text-search-type" name="search_type" defaultValue={params.search_type ?? "all"}>
                  <option value="all">전체</option>
                  <option value="title">제목</option>
                  <option value="skill">관련 기술</option>
                  <option value="description">프로젝트 내용</option>
                </select>
                <div className="default-input-type icon-right">
                  <input
                    autoComplete="off"
                    className="theme-wishket wishket-text search-text"
                    name="q"
                    defaultValue={params.q}
                    type="text"
                    placeholder="프로젝트 검색"
                  />
                  <span className="text-unit active" data-action-icon="search">
                    <button type="submit" style={{ background: "none", border: 0, padding: 0 }}>
                      <img
                        src="/wishket/static/renewal/img/stack/icon-search.png"
                        srcSet="/wishket/static/renewal/img/stack/icon-search.png 1x, /wishket/static/renewal/img/stack/icon-search@2x.png 2x, /wishket/static/renewal/img/stack/icon-search@3x.png 3x"
                        alt="검색"
                        style={{ marginRight: 8, cursor: "pointer" }}
                      />
                    </button>
                  </span>
                </div>
              </div>
            </div>
            <div className="history-project-notify mb32">
              <div className="history-project-notify-header mb24">
                <img
                  className="header-icon"
                  src="/wishket/static/img/project/search/history-project-noti-icon.png"
                  srcSet="/wishket/static/img/project/search/history-project-noti-icon.png 1x, /wishket/static/img/project/search/history-project-noti-icon@2x.png 2x, /wishket/static/img/project/search/history-project-noti-icon@3x.png 3x"
                  alt=""
                />
                <p className="history-project-noti-guide-text subtitle-2-medium text900">
                  {isFreelancer ? "내 기술과 경력에 맞는 프로젝트를 AI가 골라 드립니다." : "이 프로젝트를 담당한 매니저에게 견적부터 매칭까지 모두 상담받아보세요."}
                </p>
                <Link href={isFreelancer ? "/me/recommendations" : "/ai-estimate"}>
                  <button className="add-history-project-similar body-2-medium text-white" type="button">
                    {isFreelancer ? "AI 맞춤 추천 받기" : "무료로 상담받기"}
                    <img
                      className="action-icon"
                      src="/wishket/static/img/project/search/history-project-noti-arrow.png"
                      srcSet="/wishket/static/img/project/search/history-project-noti-arrow.png 1x, /wishket/static/img/project/search/history-project-noti-arrow@2x.png 2x, /wishket/static/img/project/search/history-project-noti-arrow@3x.png 3x"
                      alt=""
                    />
                  </button>
                </Link>
              </div>
            </div>
            <div className="search-filter-group">
              <div className="search-filter-btn-group">
                <img
                  className="btn-action-help-img"
                  src="/wishket/static/renewal/img/project/search/img-bubble-project-filter.png"
                  srcSet="/wishket/static/renewal/img/project/search/img-bubble-project-filter.png 1x, /wishket/static/renewal/img/project/search/img-bubble-project-filter@2x.png 2x, /wishket/static/renewal/img/project/search/img-bubble-project-filter@3x.png 3x"
                  alt=""
                />
                <span className={`btn-filter-action-chip text600${params.category || params.skill ? " active" : ""}`}>
                  <img
                    className="chip-filter-icon chip-filter-icon-inactive"
                    src="/wishket/static/renewal/img/project/search/icon-chip-filter.png"
                    alt=""
                  />
                  전체 필터
                </span>
                {CATEGORIES.map((item) => (
                  <Link
                    key={item}
                    className={`btn-filter-action-chip text600${params.category === item ? " active" : ""}`}
                    href={queryWith({ category: params.category === item ? undefined : item })}
                  >
                    {item}
                  </Link>
                ))}
              </div>
              <div className="search-filter-manage-group">
                <Link className="btn-text btn-transparent btn-search-action" href="/projects" style={{ marginRight: 24 }}>
                  <img
                    src="/wishket/static/renewal/img/project/search/btn-icon-refresh-s.png"
                    srcSet="/wishket/static/renewal/img/project/search/btn-icon-refresh-s.png 1x, /wishket/static/renewal/img/project/search/btn-icon-refresh-s@2x.png 2x, /wishket/static/renewal/img/project/search/btn-icon-refresh-s@3x.png 3x"
                    alt=""
                  />
                  필터 초기화
                </Link>
              </div>
            </div>
            <details className="wb-project-filters">
              <summary>상세 필터</summary>
              <div className="search-filter-wrapper">
                <select name="skill" defaultValue={params.skill ?? ""} className="wishket-select theme-wishket">
                  <option value="">기술 전체</option>
                  {SKILL_OPTIONS.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
                <select name="recruit" defaultValue={recruit} className="wishket-select theme-wishket">
                  <option value="all">모집 상태 전체</option>
                  <option value="scheduled">모집 예정</option>
                  <option value="recruiting">모집 중</option>
                  <option value="closed">모집 마감</option>
                </select>
                <input name="budgetMin" type="number" placeholder="최소 예산" defaultValue={params.budgetMin} />
                <input name="budgetMax" type="number" placeholder="최대 예산" defaultValue={params.budgetMax} />
                <input name="deadline" type="date" defaultValue={params.deadline} />
                <button className="btn btn-blg" type="submit">
                  필터 적용
                </button>
              </div>
            </details>
            <div className="search-sorting-group mb32">
              <div className="result-count-box">
                <p className="body-1 text700">
                  <span className="body-1-medium text700">{result.total.toLocaleString("ko-KR")}</span>개의 프로젝트
                </p>
              </div>
              <div className="result-sort-box">
                <Link
                  className="btn-sort-box btn-exclude-closed body-2 text600"
                  href={queryWith({ recruit: recruit === "recruiting" ? "all" : "recruiting" })}
                >
                  <img
                    className={recruit === "recruiting" ? "sort-btn-active" : "sort-btn-inactive"}
                    src={
                      recruit === "recruiting"
                        ? "/wishket/static/renewal/img/project/search/input-checkbox-round-on.png"
                        : "/wishket/static/renewal/img/project/search/input-checkbox-round-off.png"
                    }
                    alt=""
                  />
                  모집 마감 제외
                </Link>
                <AutoSubmitSelect name="sort" defaultValue={params.sort ?? "latest"}>
                  <option value="latest">최신 등록 순</option>
                  <option value="deadline">마감 임박 순</option>
                  <option value="budget">금액 높은 순</option>
                </AutoSubmitSelect>
              </div>
            </div>
          </form>
          <div className="result-section" id="projectListView">
            <div className="search-result">
              {result.items.length === 0 ? <p className="muted">조건에 맞는 프로젝트가 없습니다.</p> : null}
              {result.items.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>
          </div>
          <div className="list-pagination">
            {Array.from({ length: pages }, (_, index) => (
              <Link key={index} href={queryWith({ page: String(index + 1) })}>
                {index + 1}
              </Link>
            ))}
          </div>
        </div>
    </main>
  );
}
