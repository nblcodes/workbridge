import "server-only";

import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { PAGE_SIZE, PLATFORM_FEE_RATE, publicRecruitStatus } from "@/lib/constants";
import { toDateInput } from "@/lib/format";
import type {
  AiEstimate,
  Application,
  Bookmark,
  Contract,
  ContractDocument,
  Notification,
  NotificationType,
  Payment,
  Profile,
  Project,
  ProjectListItem,
  ProjectQuery,
  Review,
  Role,
  SessionUser,
} from "@/lib/types";

type DemoUser = {
  id: string;
  email: string;
  password_hash: string;
};

type DemoDb = {
  users: DemoUser[];
  profiles: Profile[];
  projects: Project[];
  applications: Application[];
  bookmarks: Bookmark[];
  notifications: Notification[];
  contracts: Contract[];
  payments: Payment[];
  reviews: Review[];
  estimates: AiEstimate[];
  documents: ContractDocument[];
};

const DATA_DIR = path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "workbridge.json");

function nowIso() {
  return new Date().toISOString();
}

function daysFromNow(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString();
}

function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const next = scryptSync(password, salt, 32);
  const prev = Buffer.from(hash, "hex");
  return prev.length === next.length && timingSafeEqual(prev, next);
}

function emptyProfile(id: string, email: string, name: string | null): Profile {
  const stamp = nowIso();
  return {
    id,
    role: null,
    name,
    email,
    avatar_url: null,
    bio: null,
    company_name: null,
    business_field: null,
    website: null,
    category: null,
    skills: [],
    career_years: null,
    hourly_rate: null,
    portfolio_url: null,
    created_at: stamp,
    updated_at: stamp,
  };
}

function seedDb(): DemoDb {
  const clientId = "11111111-1111-4111-8111-111111111111";
  const freelancerId = "22222222-2222-4222-8222-222222222222";
  const freelancer2Id = "33333333-3333-4333-8333-333333333333";
  const stamp = nowIso();

  const profiles: Profile[] = [
    {
      ...emptyProfile(clientId, "client@demo.workbridge.kr", "김의뢰"),
      role: "client",
      company_name: "브릿지랩",
      business_field: "IT/소프트웨어",
      website: "https://example.com",
      bio: "외주 프로젝트를 안전하게 맡기고 싶은 스타트업입니다.",
    },
    {
      ...emptyProfile(freelancerId, "freelancer@demo.workbridge.kr", "박프리"),
      role: "freelancer",
      category: "웹 개발",
      skills: ["TypeScript", "React", "Next.js", "SQL"],
      career_years: 6,
      hourly_rate: 45000,
      portfolio_url: "https://example.com/portfolio",
      bio: "매칭 플랫폼과 결제 흐름을 주로 만듭니다.",
    },
    {
      ...emptyProfile(freelancer2Id, "designer@demo.workbridge.kr", "이디자인"),
      role: "freelancer",
      category: "디자인",
      skills: ["Figma", "React"],
      career_years: 4,
      hourly_rate: 38000,
      portfolio_url: "https://example.com/design",
      bio: "서비스 UI와 디자인 시스템을 담당합니다.",
    },
  ];

  const projects: Project[] = [
    {
      id: "p-recruit-1",
      client_id: clientId,
      title: "예약·결제 기능이 있는 중개 플랫폼 구축",
      description:
        "의뢰인과 전문가를 연결하는 웹 플랫폼이 필요합니다. 회원가입, 프로젝트 등록, 지원, 알림, 결제 흐름을 포함해 주세요.",
      category: "IT 서비스",
      skills: ["Next.js", "TypeScript", "SQL"],
      budget: 12000000,
      duration_days: 60,
      recruit_start_at: daysFromNow(-3),
      recruit_end_at: daysFromNow(12),
      status: "recruiting",
      deleted_at: null,
      created_at: daysFromNow(-3),
    },
    {
      id: "p-recruit-2",
      client_id: clientId,
      title: "AI 고객문의 챗봇과 관리자 대시보드",
      description: "자주 묻는 문의를 자동 응답하고, 상담원이 이력을 확인할 수 있는 관리 화면이 필요합니다.",
      category: "AI",
      skills: ["Python", "React", "AI"],
      budget: 8500000,
      duration_days: 45,
      recruit_start_at: daysFromNow(-1),
      recruit_end_at: daysFromNow(8),
      status: "recruiting",
      deleted_at: null,
      created_at: daysFromNow(-1),
    },
    {
      id: "p-recruit-3",
      client_id: clientId,
      title: "브랜드 커머스 웹사이트 리뉴얼",
      description: "상품 목록, 장바구니, 주문 조회가 가능한 반응형 쇼핑몰을 리뉴얼합니다.",
      category: "커머스",
      skills: ["React", "Figma"],
      budget: 6400000,
      duration_days: 40,
      recruit_start_at: daysFromNow(-6),
      recruit_end_at: daysFromNow(4),
      status: "recruiting",
      deleted_at: null,
      created_at: daysFromNow(-6),
    },
    {
      id: "p-scheduled-1",
      client_id: clientId,
      title: "사내 업무 시스템 고도화",
      description: "결재, 근태, 공지를 한 화면에서 다루는 업무 시스템을 다음 달부터 시작합니다.",
      category: "업무 시스템",
      skills: ["Java", "SQL"],
      budget: 15000000,
      duration_days: 90,
      recruit_start_at: daysFromNow(5),
      recruit_end_at: daysFromNow(25),
      status: "scheduled",
      deleted_at: null,
      created_at: stamp,
    },
    {
      id: "p-closed-1",
      client_id: clientId,
      title: "기업 홈페이지 유지보수",
      description: "콘텐츠 수정과 오류 대응을 위한 유지보수 프로젝트입니다.",
      category: "유지보수",
      skills: ["JavaScript"],
      budget: 2000000,
      duration_days: 30,
      recruit_start_at: daysFromNow(-20),
      recruit_end_at: daysFromNow(-2),
      status: "closed",
      deleted_at: null,
      created_at: daysFromNow(-20),
    },
    {
      id: "p-progress-1",
      client_id: clientId,
      title: "교육 LMS 관리자 화면 개발",
      description: "수강 현황과 과제 제출을 관리하는 LMS 화면을 개발합니다.",
      category: "웹사이트",
      skills: ["Next.js", "SQL"],
      budget: 9800000,
      duration_days: 50,
      recruit_start_at: daysFromNow(-30),
      recruit_end_at: daysFromNow(-10),
      status: "in_progress",
      deleted_at: null,
      created_at: daysFromNow(-30),
    },
  ];

  const applications: Application[] = [
    {
      id: "a-1",
      project_id: "p-recruit-1",
      freelancer_id: freelancer2Id,
      cover_letter: "커머스와 매칭 서비스 UI를 다수 진행했습니다.",
      proposed_amount: 11000000,
      proposed_days: 55,
      agreed_amount: null,
      status: "pending",
      reject_reason: null,
      created_at: daysFromNow(-1),
    },
    {
      id: "a-progress",
      project_id: "p-progress-1",
      freelancer_id: freelancerId,
      cover_letter: "LMS와 관리자 화면 경험이 있습니다.",
      proposed_amount: 9800000,
      proposed_days: 50,
      agreed_amount: 9800000,
      status: "accepted",
      reject_reason: null,
      created_at: daysFromNow(-20),
    },
  ];

  const contracts: Contract[] = [
    {
      id: "c-progress",
      project_id: "p-progress-1",
      application_id: "a-progress",
      client_id: clientId,
      freelancer_id: freelancerId,
      amount: 9800000,
      duration_days: 50,
      status: "signed",
      client_signed_at: daysFromNow(-12),
      freelancer_signed_at: daysFromNow(-12),
      counter_amount: null,
      negotiation_turn: "freelancer",
      delivery_note: null,
      delivery_url: null,
      created_at: daysFromNow(-13),
    },
  ];

  const payments: Payment[] = [
    {
      id: "pay-progress",
      contract_id: "c-progress",
      payer_id: clientId,
      amount: 9800000,
      fee_amount: 980000,
      payout_amount: 8820000,
      status: "paid",
      order_id: "order-progress",
      payment_key: "demo-paid",
      paid_at: daysFromNow(-11),
      paid_out_at: null,
      created_at: daysFromNow(-12),
    },
  ];

  return {
    users: [
      { id: clientId, email: "client@demo.workbridge.kr", password_hash: hashPassword("demo1234") },
      { id: freelancerId, email: "freelancer@demo.workbridge.kr", password_hash: hashPassword("demo1234") },
      { id: freelancer2Id, email: "designer@demo.workbridge.kr", password_hash: hashPassword("demo1234") },
    ],
    profiles,
    projects,
    applications,
    bookmarks: [],
    notifications: [
      {
        id: "n-1",
        user_id: clientId,
        type: "application_received",
        title: "새 지원서가 도착했습니다",
        body: "예약·결제 기능이 있는 중개 플랫폼 구축에 지원자가 있습니다.",
        href: "/projects/p-recruit-1/applicants",
        read_at: null,
        created_at: daysFromNow(-1),
      },
    ],
    contracts,
    payments,
    reviews: [],
    estimates: [],
    documents: [],
  };
}

function normalizeContract(contract: Contract): Contract {
  return {
    ...contract,
    counter_amount: contract.counter_amount ?? null,
    negotiation_turn: contract.negotiation_turn ?? "freelancer",
    delivery_note: contract.delivery_note ?? null,
    delivery_url: contract.delivery_url ?? null,
  };
}

function loadDb(): DemoDb {
  if (!existsSync(DATA_FILE)) {
    const seeded = seedDb();
    saveDb(seeded);
    return seeded;
  }
  const db = JSON.parse(readFileSync(DATA_FILE, "utf8")) as DemoDb;
  db.contracts = db.contracts.map(normalizeContract);
  db.documents ??= [];
  return db;
}

function saveDb(db: DemoDb) {
  mkdirSync(DATA_DIR, { recursive: true });
  const next = JSON.stringify(db, null, 2);
  if (existsSync(DATA_FILE) && readFileSync(DATA_FILE, "utf8") === next) return;
  writeFileSync(DATA_FILE, next, "utf8");
}

function withDb<T>(fn: (db: DemoDb) => T): T {
  const db = loadDb();
  syncProjectLifecycle(db);
  const result = fn(db);
  saveDb(db);
  return result;
}

function readDb<T>(fn: (db: DemoDb) => T): T {
  const db = loadDb();
  const changed = syncProjectLifecycle(db);
  if (changed) saveDb(db);
  return fn(db);
}

function addNotification(
  db: DemoDb,
  userId: string,
  type: NotificationType,
  title: string,
  body: string,
  href: string,
) {
  db.notifications.unshift({
    id: crypto.randomUUID(),
    user_id: userId,
    type,
    title,
    body,
    href,
    read_at: null,
    created_at: nowIso(),
  });
}

function rejectPending(db: DemoDb, projectId: string, reason: Application["reject_reason"], exceptId?: string) {
  for (const application of db.applications) {
    if (application.project_id !== projectId || application.status !== "pending") continue;
    if (exceptId && application.id === exceptId) continue;
    application.status = "rejected";
    application.reject_reason = reason;
    addNotification(
      db,
      application.freelancer_id,
      reason === "closed" ? "recruitment_closed" : "application_auto_rejected",
      reason === "closed" ? "모집이 마감되었습니다" : "다른 지원자가 선정되었습니다",
      "지원하신 프로젝트의 모집 결과가 업데이트되었습니다.",
      "/me/applications",
    );
  }
}

function syncProjectLifecycle(db: DemoDb) {
  let changed = false;
  const now = Date.now();
  for (const project of db.projects) {
    if (project.deleted_at) continue;
    if (project.status === "scheduled" && new Date(project.recruit_start_at).getTime() <= now) {
      project.status = "recruiting";
      changed = true;
    }
    if (
      (project.status === "scheduled" || project.status === "recruiting") &&
      new Date(project.recruit_end_at).getTime() < now
    ) {
      project.status = "closed";
      rejectPending(db, project.id, "closed");
      changed = true;
    }
  }
  return changed;
}

function profileOf(db: DemoDb, id: string) {
  return db.profiles.find((item) => item.id === id) ?? null;
}

export function demoGetUserById(id: string): SessionUser | null {
  return readDb((db) => {
    const user = db.users.find((item) => item.id === id);
    const profile = profileOf(db, id);
    if (!user || !profile) return null;
    return { id: user.id, email: user.email, profile };
  });
}

export function demoSignUp(email: string, password: string, name: string) {
  return withDb((db) => {
    if (db.users.some((item) => item.email === email)) {
      throw new Error("이미 가입된 이메일입니다.");
    }
    const id = crypto.randomUUID();
    db.users.push({ id, email, password_hash: hashPassword(password) });
    db.profiles.push(emptyProfile(id, email, name));
    return id;
  });
}

export function demoSignIn(email: string, password: string) {
  return readDb((db) => {
    const user = db.users.find((item) => item.email === email);
    if (!user || !verifyPassword(password, user.password_hash)) {
      throw new Error("이메일 또는 비밀번호가 올바르지 않습니다.");
    }
    return user.id;
  });
}

export function demoUpdateProfile(userId: string, patch: Partial<Profile>) {
  return withDb((db) => {
    const profile = profileOf(db, userId);
    if (!profile) throw new Error("프로필을 찾을 수 없습니다.");
    Object.assign(profile, patch, { id: userId, email: profile.email, updated_at: nowIso() });
    return profile;
  });
}

export function demoListProjects(query: ProjectQuery, viewerId?: string | null) {
  return readDb((db) => {
    const page = Math.max(1, query.page ?? 1);
    let rows = db.projects.filter((project) => !project.deleted_at);
    if (query.q) {
      const q = query.q.toLowerCase();
      rows = rows.filter((project) => {
        const title = project.title.toLowerCase().includes(q);
        const description = project.description.toLowerCase().includes(q);
        const skill = project.skills.some((item) => item.toLowerCase().includes(q));
        if (query.searchType === "title") return title;
        if (query.searchType === "description") return description;
        if (query.searchType === "skill") return skill;
        return title || description || skill;
      });
    }
    if (query.category) rows = rows.filter((project) => project.category === query.category);
    if (query.skill) rows = rows.filter((project) => project.skills.includes(query.skill!));
    if (query.budgetMin) rows = rows.filter((project) => project.budget >= query.budgetMin!);
    if (query.budgetMax) rows = rows.filter((project) => project.budget <= query.budgetMax!);
    if (query.deadline) {
      rows = rows.filter((project) => toDateInput(project.recruit_end_at) <= query.deadline!);
    }
    if (query.recruit && query.recruit !== "all") {
      rows = rows.filter((project) => publicRecruitStatus(project.status) === query.recruit);
    }
    if (query.sort === "deadline") {
      rows = [...rows].sort((a, b) => a.recruit_end_at.localeCompare(b.recruit_end_at));
    } else if (query.sort === "budget") {
      rows = [...rows].sort((a, b) => b.budget - a.budget);
    } else {
      rows = [...rows].sort((a, b) => b.created_at.localeCompare(a.created_at));
    }
    const total = rows.length;
    const sliced = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
    const items: ProjectListItem[] = sliced.map((project) => toListItem(db, project, viewerId));
    return { items, total, page, pageSize: PAGE_SIZE };
  });
}

function toListItem(db: DemoDb, project: Project, viewerId?: string | null): ProjectListItem {
  const client = profileOf(db, project.client_id);
  return {
    ...project,
    client_name: client?.name ?? null,
    client_company: client?.company_name ?? null,
    applicant_count: new Set(db.applications.filter((item) => item.project_id === project.id).map((item) => item.freelancer_id)).size,
    bookmark_count: db.bookmarks.filter((item) => item.project_id === project.id).length,
    bookmarked: Boolean(viewerId && db.bookmarks.some((item) => item.user_id === viewerId && item.project_id === project.id)),
  };
}

export function demoGetProject(id: string, viewerId?: string | null) {
  return readDb((db) => {
    const project = db.projects.find((item) => item.id === id && !item.deleted_at);
    if (!project) return null;
    return toListItem(db, project, viewerId);
  });
}

export function demoListRecent(options: { limit: number; recruitingOnly: boolean }, viewerId?: string | null) {
  return readDb((db) =>
    db.projects
      .filter((item) => !item.deleted_at && (!options.recruitingOnly || item.status === "recruiting"))
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, options.limit)
      .map((item) => toListItem(db, item, viewerId)),
  );
}

export function demoGetProjectsByIds(ids: string[], viewerId?: string | null) {
  return readDb((db) =>
    db.projects.filter((item) => !item.deleted_at && ids.includes(item.id)).map((item) => toListItem(db, item, viewerId)),
  );
}

export function demoRecommended(projectId: string, viewerId?: string | null) {
  return readDb((db) => {
    const current = db.projects.find((item) => item.id === projectId);
    if (!current) return [];
    return db.projects
      .filter((item) => !item.deleted_at && item.id !== projectId)
      .filter(
        (item) =>
          item.category === current.category || item.skills.some((skill) => current.skills.includes(skill)),
      )
      .slice(0, 3)
      .map((item) => toListItem(db, item, viewerId));
  });
}

export function demoCreateProject(userId: string, input: Omit<Project, "id" | "client_id" | "status" | "deleted_at" | "created_at">) {
  return withDb((db) => {
    const profile = profileOf(db, userId);
    if (profile?.role !== "client") throw new Error("의뢰인만 프로젝트를 등록할 수 있습니다.");
    const start = new Date(input.recruit_start_at).getTime();
    const status = start > Date.now() ? "scheduled" : "recruiting";
    const project: Project = {
      ...input,
      id: crypto.randomUUID(),
      client_id: userId,
      status,
      deleted_at: null,
      created_at: nowIso(),
    };
    db.projects.unshift(project);
    return project;
  });
}

export function demoUpdateProject(userId: string, projectId: string, input: Partial<Project>) {
  return withDb((db) => {
    const project = db.projects.find((item) => item.id === projectId && !item.deleted_at);
    if (!project || project.client_id !== userId) throw new Error("수정 권한이 없습니다.");
    if (!["scheduled", "recruiting", "closed"].includes(project.status)) {
      throw new Error("모집 단계에서만 프로젝트를 수정할 수 있습니다.");
    }
    const hasApplicants = db.applications.some((item) => item.project_id === projectId);
    if (hasApplicants && (input.budget !== undefined || input.recruit_end_at !== undefined)) {
      if (input.budget !== undefined && input.budget !== project.budget) {
        throw new Error("지원자가 있는 프로젝트는 예산을 변경할 수 없습니다.");
      }
      if (input.recruit_end_at && input.recruit_end_at !== project.recruit_end_at) {
        throw new Error("지원자가 있는 프로젝트는 마감일을 변경할 수 없습니다.");
      }
    }
    Object.assign(project, input, { id: project.id, client_id: project.client_id });
    return project;
  });
}

export function demoSoftDeleteProject(userId: string, projectId: string) {
  return withDb((db) => {
    const project = db.projects.find((item) => item.id === projectId && !item.deleted_at);
    if (!project || project.client_id !== userId) throw new Error("삭제 권한이 없습니다.");
    if (["contract_pending", "in_progress", "delivered", "completed"].includes(project.status)) {
      throw new Error("거래가 진행 중인 프로젝트는 삭제할 수 없습니다.");
    }
    project.deleted_at = nowIso();
  });
}

export function demoCloseProject(userId: string, projectId: string) {
  return withDb((db) => {
    const project = db.projects.find((item) => item.id === projectId && !item.deleted_at);
    if (!project || project.client_id !== userId) throw new Error("마감 권한이 없습니다.");
    if (project.status !== "recruiting" && project.status !== "scheduled") {
      throw new Error("모집 단계에서만 마감할 수 있습니다.");
    }
    project.status = "closed";
    rejectPending(db, projectId, "closed");
  });
}

export function demoCancelProject(userId: string, projectId: string) {
  return withDb((db) => {
    const project = db.projects.find((item) => item.id === projectId && !item.deleted_at);
    if (!project || project.client_id !== userId) throw new Error("취소 권한이 없습니다.");
    if (!["scheduled", "recruiting", "closed", "contract_pending"].includes(project.status)) {
      throw new Error("계약 체결 이전에만 취소할 수 있습니다.");
    }
    const signed = db.contracts.some((item) => item.project_id === projectId && item.status === "signed");
    if (signed) throw new Error("계약 체결 이후에는 취소할 수 없습니다.");
    const open = db.contracts.find((item) => item.project_id === projectId && ["negotiating", "signing"].includes(item.status));
    if (open) {
      open.status = "cancelled";
      const accepted = db.applications.find((item) => item.id === open.application_id);
      if (accepted) {
        accepted.status = "rejected";
        accepted.reject_reason = "closed";
      }
      addNotification(db, open.freelancer_id, "recruitment_closed", "프로젝트가 취소되었습니다", `${project.title} 프로젝트가 의뢰인 요청으로 취소되었습니다.`, "/me/applications");
    }
    project.status = "cancelled";
    rejectPending(db, projectId, "closed");
  });
}

export function demoApply(userId: string, projectId: string, cover: string, amount: number, days: number) {
  return withDb((db) => {
    const profile = profileOf(db, userId);
    if (profile?.role !== "freelancer") throw new Error("프리랜서만 지원할 수 있습니다.");
    const project = db.projects.find((item) => item.id === projectId && !item.deleted_at);
    if (!project || project.status !== "recruiting") throw new Error("모집 중인 프로젝트에만 지원할 수 있습니다.");
    if (
      db.applications.some(
        (item) =>
          item.project_id === projectId &&
          item.freelancer_id === userId &&
          (item.status === "pending" || item.status === "accepted"),
      )
    ) {
      throw new Error("이미 지원한 프로젝트입니다.");
    }
    const application: Application = {
      id: crypto.randomUUID(),
      project_id: projectId,
      freelancer_id: userId,
      cover_letter: cover,
      proposed_amount: amount,
      proposed_days: days,
      agreed_amount: null,
      status: "pending",
      reject_reason: null,
      created_at: nowIso(),
    };
    db.applications.unshift(application);
    addNotification(
      db,
      project.client_id,
      "application_received",
      "새 지원서가 도착했습니다",
      `${project.title}에 새로운 지원이 있습니다.`,
      `/projects/${projectId}/applicants`,
    );
    return application;
  });
}

export function demoListApplicants(userId: string, projectId: string) {
  return readDb((db) => {
    const project = db.projects.find((item) => item.id === projectId);
    if (!project || project.client_id !== userId) throw new Error("지원자 목록을 볼 권한이 없습니다.");
    return db.applications
      .filter((item) => item.project_id === projectId)
      .map((application) => ({
        ...application,
        freelancer: profileOf(db, application.freelancer_id),
      }));
  });
}

export function demoMyApplications(userId: string) {
  return readDb((db) =>
    db.applications
      .filter((item) => item.freelancer_id === userId)
      .map((application) => ({
        ...application,
        project: db.projects.find((item) => item.id === application.project_id) ?? null,
      })),
  );
}

export function demoMyProjects(userId: string) {
  return readDb((db) =>
    db.projects.filter((item) => item.client_id === userId && !item.deleted_at).map((item) => toListItem(db, item, userId)),
  );
}

export function demoAcceptApplication(userId: string, applicationId: string, agreedAmount: number) {
  return withDb((db) => {
    const application = db.applications.find((item) => item.id === applicationId);
    if (!application) throw new Error("지원서를 찾을 수 없습니다.");
    const project = db.projects.find((item) => item.id === application.project_id);
    if (!project || project.client_id !== userId) throw new Error("수락 권한이 없습니다.");
    if (application.status !== "pending") throw new Error("검토 중인 지원서만 수락할 수 있습니다.");
    if (
      db.contracts.some(
        (item) =>
          item.project_id === project.id && ["negotiating", "signing", "signed"].includes(item.status),
      )
    ) {
      throw new Error("이미 진행 중인 계약이 있습니다.");
    }
    application.status = "accepted";
    application.agreed_amount = agreedAmount;
    project.status = "contract_pending";
    rejectPending(db, project.id, "auto", application.id);
    addNotification(
      db,
      application.freelancer_id,
      "application_accepted",
      "지원이 수락되었습니다",
      `${project.title} 지원이 수락되었습니다. 합의 금액을 확인해 주세요.`,
      `/me/applications`,
    );
    const contract: Contract = {
      id: crypto.randomUUID(),
      project_id: project.id,
      application_id: application.id,
      client_id: userId,
      freelancer_id: application.freelancer_id,
      amount: agreedAmount,
      duration_days: application.proposed_days,
      status: "negotiating",
      client_signed_at: null,
      freelancer_signed_at: null,
      counter_amount: null,
      negotiation_turn: "freelancer",
      delivery_note: null,
      delivery_url: null,
      created_at: nowIso(),
    };
    db.contracts.unshift(contract);
    return contract;
  });
}

export function demoRejectApplication(userId: string, applicationId: string) {
  return withDb((db) => {
    const application = db.applications.find((item) => item.id === applicationId);
    if (!application) throw new Error("지원서를 찾을 수 없습니다.");
    const project = db.projects.find((item) => item.id === application.project_id);
    if (!project || project.client_id !== userId) throw new Error("거절 권한이 없습니다.");
    if (application.status !== "pending") throw new Error("검토 중인 지원서만 거절할 수 있습니다.");
    application.status = "rejected";
    application.reject_reason = "manual";
    addNotification(
      db,
      application.freelancer_id,
      "application_rejected",
      "지원이 거절되었습니다",
      `${project.title} 지원이 거절되었습니다.`,
      "/me/applications",
    );
  });
}

export function demoRespondAmount(userId: string, contractId: string, accept: boolean) {
  return withDb((db) => {
    const contract = db.contracts.find((item) => item.id === contractId);
    if (!contract || contract.status !== "negotiating") throw new Error("금액 합의 중인 계약만 응답할 수 있습니다.");
    const project = db.projects.find((item) => item.id === contract.project_id);
    const application = db.applications.find((item) => item.id === contract.application_id);
    if (!project || !application) throw new Error("계약 정보를 찾을 수 없습니다.");
    const isFreelancer = contract.freelancer_id === userId;
    const isClient = contract.client_id === userId;
    if (!isFreelancer && !isClient) throw new Error("합의 권한이 없습니다.");
    if (isFreelancer && contract.negotiation_turn !== "freelancer") throw new Error("지금은 의뢰인 응답을 기다리는 중입니다.");
    if (isClient && contract.negotiation_turn !== "client") throw new Error("지금은 프리랜서 응답을 기다리는 중입니다.");
    if (accept) {
      if (isClient && contract.counter_amount) contract.amount = contract.counter_amount;
      contract.counter_amount = null;
      contract.status = "signing";
      application.agreed_amount = contract.amount;
      const otherId = isFreelancer ? contract.client_id : contract.freelancer_id;
      addNotification(db, otherId, "amount_agreed", "합의 금액에 동의했습니다", `${project.title} 금액 합의가 완료되었습니다.`, `/contracts/${contract.id}`);
    } else {
      contract.status = "cancelled";
      application.status = "rejected";
      application.reject_reason = "negotiation_failed";
      project.status = "recruiting";
      const otherId = isFreelancer ? contract.client_id : contract.freelancer_id;
      addNotification(db, otherId, "amount_rejected", "합의 금액이 거부되었습니다", `${project.title}이 다시 모집 상태로 돌아갔습니다.`, `/projects/${project.id}`);
    }
    return contract;
  });
}

export function demoCounterAmount(userId: string, contractId: string, amount: number) {
  return withDb((db) => {
    const contract = db.contracts.find((item) => item.id === contractId);
    if (!contract || contract.freelancer_id !== userId) throw new Error("카운터 제안 권한이 없습니다.");
    if (contract.status !== "negotiating" || contract.negotiation_turn !== "freelancer") {
      throw new Error("지금은 카운터 제안을 할 수 없습니다.");
    }
    if (!Number.isFinite(amount) || amount <= 0) throw new Error("제안 금액을 입력해 주세요.");
    const project = db.projects.find((item) => item.id === contract.project_id);
    contract.counter_amount = Math.round(amount);
    contract.negotiation_turn = "client";
    addNotification(
      db,
      contract.client_id,
      "amount_proposed",
      "프리랜서가 금액을 다시 제안했습니다",
      `${project?.title ?? "프로젝트"} 카운터 오퍼 ${contract.counter_amount.toLocaleString("ko-KR")}원`,
      `/contracts/${contract.id}`,
    );
    return contract;
  });
}

export function demoProposeAmount(userId: string, contractId: string, amount: number) {
  return withDb((db) => {
    const contract = db.contracts.find((item) => item.id === contractId);
    if (!contract || contract.client_id !== userId) throw new Error("금액 제안 권한이 없습니다.");
    if (contract.status !== "negotiating" || contract.negotiation_turn !== "client") {
      throw new Error("지금은 새 금액을 제시할 수 없습니다.");
    }
    if (!Number.isFinite(amount) || amount <= 0) throw new Error("제안 금액을 입력해 주세요.");
    const project = db.projects.find((item) => item.id === contract.project_id);
    contract.amount = Math.round(amount);
    contract.counter_amount = null;
    contract.negotiation_turn = "freelancer";
    addNotification(
      db,
      contract.freelancer_id,
      "amount_proposed",
      "의뢰인이 합의 금액을 다시 제안했습니다",
      `${project?.title ?? "프로젝트"} 제안 금액 ${contract.amount.toLocaleString("ko-KR")}원`,
      `/contracts/${contract.id}`,
    );
    return contract;
  });
}

export function demoSignContract(userId: string, contractId: string) {
  return withDb((db) => {
    const contract = db.contracts.find((item) => item.id === contractId);
    if (!contract) throw new Error("계약서를 찾을 수 없습니다.");
    if (contract.client_id !== userId && contract.freelancer_id !== userId) {
      throw new Error("서명 권한이 없습니다.");
    }
    if (contract.status === "signed") return contract;
    if (contract.status !== "signing") {
      throw new Error("금액 합의 후에 서명할 수 있습니다.");
    }
    if (contract.client_id === userId) contract.client_signed_at = nowIso();
    if (contract.freelancer_id === userId) contract.freelancer_signed_at = nowIso();
    if (contract.client_signed_at && contract.freelancer_signed_at) {
      contract.status = "signed";
      if (!db.payments.some((item) => item.contract_id === contract.id)) {
        const fee = Math.round(contract.amount * PLATFORM_FEE_RATE);
        db.payments.unshift({
          id: crypto.randomUUID(),
          contract_id: contract.id,
          payer_id: contract.client_id,
          amount: contract.amount,
          fee_amount: fee,
          payout_amount: contract.amount - fee,
          status: "ready",
          order_id: `order-${contract.id.slice(0, 8)}-${Date.now()}`,
          payment_key: null,
          paid_at: null,
          paid_out_at: null,
          created_at: nowIso(),
        });
      }
      addNotification(db, contract.client_id, "contract_signed", "계약이 체결되었습니다", "에스크로 결제를 진행해 주세요.", `/contracts/${contract.id}`);
      addNotification(db, contract.freelancer_id, "contract_signed", "계약이 체결되었습니다", "의뢰인 결제가 끝나면 작업을 시작할 수 있습니다.", `/contracts/${contract.id}`);
    }
    return contract;
  });
}

export function demoGetContract(userId: string, contractId: string) {
  return readDb((db) => {
    const contract = db.contracts.find((item) => item.id === contractId);
    if (!contract) return null;
    if (contract.client_id !== userId && contract.freelancer_id !== userId) return null;
    return {
      ...normalizeContract(contract),
      project: db.projects.find((item) => item.id === contract.project_id) ?? null,
      client: profileOf(db, contract.client_id),
      freelancer: profileOf(db, contract.freelancer_id),
      payment: db.payments.find((item) => item.contract_id === contract.id) ?? null,
    };
  });
}

export function demoListContracts(userId: string) {
  return readDb((db) =>
    db.contracts
      .filter((item) => item.client_id === userId || item.freelancer_id === userId)
      .map((contract) => ({
        ...contract,
        project: db.projects.find((item) => item.id === contract.project_id) ?? null,
      })),
  );
}

export function demoGetPaymentByOrderId(userId: string, orderId: string) {
  return readDb((db) => {
    const payment = db.payments.find((item) => item.order_id === orderId);
    if (!payment) return null;
    const contract = db.contracts.find((item) => item.id === payment.contract_id);
    if (!contract) return null;
    if (contract.client_id !== userId && contract.freelancer_id !== userId) return null;
    return { payment, contract, project: db.projects.find((item) => item.id === contract.project_id) ?? null };
  });
}

export function demoGetPaymentByContract(userId: string, contractId: string) {
  return readDb((db) => {
    const payment = db.payments.find((item) => item.contract_id === contractId);
    const contract = db.contracts.find((item) => item.id === contractId);
    if (!payment || !contract) return null;
    if (contract.client_id !== userId && contract.freelancer_id !== userId) return null;
    return { payment, contract, project: db.projects.find((item) => item.id === contract.project_id) ?? null };
  });
}

export function demoConfirmPayment(userId: string, orderId: string, amount: number, paymentKey: string) {
  return withDb((db) => {
    const payment = db.payments.find((item) => item.order_id === orderId);
    if (!payment) throw new Error("결제 정보를 찾을 수 없습니다.");
    if (payment.payer_id !== userId) throw new Error("결제 권한이 없습니다.");
    if (payment.amount !== amount) throw new Error("결제 금액이 계약 금액과 일치하지 않습니다.");
    if (payment.status === "paid" || payment.status === "paid_out") return payment;
    payment.status = "paid";
    payment.payment_key = paymentKey;
    payment.paid_at = nowIso();
    const contract = db.contracts.find((item) => item.id === payment.contract_id);
    if (contract) {
      const project = db.projects.find((item) => item.id === contract.project_id);
      if (project) project.status = "in_progress";
      addNotification(db, contract.freelancer_id, "payment_completed", "에스크로 결제가 완료되었습니다", "작업을 시작해 주세요.", `/contracts/${contract.id}`);
    }
    return payment;
  });
}

export function demoListPayments(userId: string) {
  return readDb((db) =>
    db.payments.filter((payment) => {
      const contract = db.contracts.find((item) => item.id === payment.contract_id);
      return payment.payer_id === userId || contract?.freelancer_id === userId;
    }),
  );
}

export function demoRequestDelivery(userId: string, contractId: string, note: string, url: string) {
  return withDb((db) => {
    const contract = db.contracts.find((item) => item.id === contractId);
    if (!contract || contract.freelancer_id !== userId) throw new Error("납품 권한이 없습니다.");
    const project = db.projects.find((item) => item.id === contract.project_id);
    if (!project || project.status !== "in_progress") throw new Error("작업 중인 계약만 납품할 수 있습니다.");
    if (!note.trim()) throw new Error("납품 내용을 입력해 주세요.");
    contract.delivery_note = note.trim();
    contract.delivery_url = url.trim() || null;
    project.status = "delivered";
    addNotification(db, contract.client_id, "delivery_requested", "납품이 요청되었습니다", `${project.title} 결과물을 확인해 주세요.`, `/contracts/${contract.id}`);
  });
}

export function demoRefundPayment(userId: string, contractId: string, reason: string) {
  return withDb((db) => {
    const contract = db.contracts.find((item) => item.id === contractId);
    if (!contract || contract.client_id !== userId) throw new Error("환불 권한이 없습니다.");
    const project = db.projects.find((item) => item.id === contract.project_id);
    const payment = db.payments.find((item) => item.contract_id === contractId);
    if (!project || !payment) throw new Error("결제 정보를 찾을 수 없습니다.");
    if (payment.status === "refunded") return payment;
    if (payment.status !== "paid") throw new Error("에스크로 보관 중인 결제만 환불할 수 있습니다.");
    if (!["in_progress", "delivered"].includes(project.status)) {
      throw new Error("작업 중이거나 납품된 계약만 환불할 수 있습니다.");
    }
    payment.status = "refunded";
    payment.refunded_at = nowIso();
    payment.refund_reason = reason.trim() || null;
    project.status = "cancelled";
    contract.status = "cancelled";
    addNotification(
      db,
      contract.freelancer_id,
      "payment_refunded",
      "결제가 환불되었습니다",
      reason.trim() || `${project.title} 에스크로 결제가 환불되었습니다.`,
      `/contracts/${contract.id}`,
    );
    return payment;
  });
}

export function demoFindPaymentByOrderId(orderId: string) {
  return readDb((db) => db.payments.find((item) => item.order_id === orderId) ?? null);
}

export function demoApplyWebhookPayment(orderId: string, paymentKey: string, status: string) {
  return withDb((db) => {
    const payment = db.payments.find((item) => item.order_id === orderId);
    if (!payment) return null;
    if (status === "DONE" && payment.status === "ready") {
      payment.status = "paid";
      payment.payment_key = paymentKey;
      payment.paid_at = nowIso();
      const contract = db.contracts.find((item) => item.id === payment.contract_id);
      const project = contract ? db.projects.find((item) => item.id === contract.project_id) : null;
      if (project) project.status = "in_progress";
      if (contract) {
        addNotification(db, contract.freelancer_id, "payment_completed", "에스크로 결제가 완료되었습니다", "작업을 시작해 주세요.", `/contracts/${contract.id}`);
      }
    }
    if (status === "CANCELED" && payment.status === "paid") {
      payment.status = "refunded";
      payment.refunded_at = nowIso();
      const contract = db.contracts.find((item) => item.id === payment.contract_id);
      const project = contract ? db.projects.find((item) => item.id === contract.project_id) : null;
      if (project) project.status = "cancelled";
      if (contract) contract.status = "cancelled";
    }
    return payment;
  });
}

export function demoApproveCompletion(userId: string, contractId: string) {
  return withDb((db) => {
    const contract = db.contracts.find((item) => item.id === contractId);
    if (!contract || contract.client_id !== userId) throw new Error("완료 승인 권한이 없습니다.");
    const project = db.projects.find((item) => item.id === contract.project_id);
    const payment = db.payments.find((item) => item.contract_id === contractId);
    if (!project || !payment || project.status !== "delivered") {
      throw new Error("납품 요청 후에만 완료 승인할 수 있습니다.");
    }
    project.status = "completed";
    payment.status = "paid_out";
    payment.paid_out_at = nowIso();
    addNotification(db, contract.freelancer_id, "completion_approved", "프로젝트가 완료되었습니다", "수수료 차감 후 정산이 완료되었습니다.", `/contracts/${contract.id}`);
    addNotification(db, contract.client_id, "review_requested", "상호 평가를 남겨 주세요", `${project.title} 리뷰를 작성할 수 있습니다.`, `/reviews/new/${contract.id}`);
    addNotification(db, contract.freelancer_id, "review_requested", "상호 평가를 남겨 주세요", `${project.title} 리뷰를 작성할 수 있습니다.`, `/reviews/new/${contract.id}`);
  });
}

export function demoCreateReview(userId: string, contractId: string, rating: number, content: string, tags: string[]) {
  return withDb((db) => {
    const contract = db.contracts.find((item) => item.id === contractId);
    if (!contract) throw new Error("계약을 찾을 수 없습니다.");
    const project = db.projects.find((item) => item.id === contract.project_id);
    if (!project || project.status !== "completed") throw new Error("완료된 프로젝트만 평가할 수 있습니다.");
    if (contract.client_id !== userId && contract.freelancer_id !== userId) {
      throw new Error("평가 권한이 없습니다.");
    }
    if (db.reviews.some((item) => item.contract_id === contractId && item.reviewer_id === userId)) {
      throw new Error("리뷰는 한 번만 작성할 수 있습니다.");
    }
    const review: Review = {
      id: crypto.randomUUID(),
      contract_id: contractId,
      project_id: contract.project_id,
      reviewer_id: userId,
      reviewee_id: contract.client_id === userId ? contract.freelancer_id : contract.client_id,
      rating,
      content,
      tags,
      created_at: nowIso(),
    };
    db.reviews.unshift(review);
    return review;
  });
}

export function demoReviewsFor(userId: string) {
  return readDb((db) => db.reviews.filter((item) => item.reviewee_id === userId));
}

export function demoHasReviewed(userId: string, contractId: string) {
  return readDb((db) => db.reviews.some((item) => item.contract_id === contractId && item.reviewer_id === userId));
}

export function demoAverageRating(userId: string) {
  return readDb((db) => {
    const rows = db.reviews.filter((item) => item.reviewee_id === userId);
    if (!rows.length) return 0;
    return rows.reduce((sum, item) => sum + item.rating, 0) / rows.length;
  });
}

export function demoToggleBookmark(userId: string, projectId: string) {
  return withDb((db) => {
    const index = db.bookmarks.findIndex((item) => item.user_id === userId && item.project_id === projectId);
    if (index >= 0) {
      db.bookmarks.splice(index, 1);
      return false;
    }
    db.bookmarks.push({ user_id: userId, project_id: projectId, created_at: nowIso() });
    return true;
  });
}

export function demoListBookmarks(userId: string) {
  return readDb((db) =>
    db.bookmarks
      .filter((item) => item.user_id === userId)
      .map((item) => db.projects.find((project) => project.id === item.project_id && !project.deleted_at))
      .filter((item): item is Project => Boolean(item))
      .map((project) => toListItem(db, project, userId)),
  );
}

export function demoListNotifications(userId: string) {
  return readDb((db) => db.notifications.filter((item) => item.user_id === userId));
}

export function demoUnreadCount(userId: string) {
  return readDb((db) => db.notifications.filter((item) => item.user_id === userId && !item.read_at).length);
}

export function demoMarkRead(userId: string, notificationId: string) {
  return withDb((db) => {
    const item = db.notifications.find((row) => row.id === notificationId && row.user_id === userId);
    if (item && !item.read_at) item.read_at = nowIso();
    return item ?? null;
  });
}

export function demoMarkAllRead(userId: string) {
  return withDb((db) => {
    for (const item of db.notifications) {
      if (item.user_id === userId && !item.read_at) item.read_at = nowIso();
    }
  });
}

export function demoCountEstimatesSince(userId: string, since: string) {
  return readDb((db) => db.estimates.filter((item) => item.user_id === userId && item.created_at >= since).length);
}

export function demoSaveEstimate(estimate: AiEstimate) {
  return withDb((db) => {
    db.estimates.unshift(estimate);
    return estimate;
  });
}

export function demoGetEstimate(id: string) {
  return readDb((db) => db.estimates.find((item) => item.id === id) ?? null);
}

export function demoGetContractDocument(contractId: string) {
  return readDb((db) => db.documents.find((item) => item.contract_id === contractId) ?? null);
}

export function demoSaveContractDocument(document: ContractDocument) {
  return withDb((db) => {
    const index = db.documents.findIndex((item) => item.contract_id === document.contract_id);
    if (index >= 0) db.documents[index] = document;
    else db.documents.push(document);
    return document;
  });
}

export function demoListFreelancers(query: { q?: string; category?: string; skill?: string } = {}) {
  return readDb((db) =>
    db.profiles.filter((item) => {
      if (item.role !== "freelancer") return false;
      if (query.category && item.category !== query.category) return false;
      if (query.skill && !item.skills.includes(query.skill)) return false;
      if (query.q) {
        const q = query.q.toLowerCase();
        const hay = `${item.name ?? ""} ${item.bio ?? ""} ${item.category ?? ""} ${item.skills.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }),
  );
}

export function demoGetPublicProfile(id: string) {
  return readDb((db) => profileOf(db, id));
}

export function demoSetRole(userId: string, role: Role) {
  return demoUpdateProfile(userId, { role });
}

export function isClientProfileComplete(profile: Profile) {
  return Boolean(profile.name && profile.company_name && profile.business_field);
}

export function isFreelancerProfileComplete(profile: Profile) {
  return Boolean(
    profile.name &&
      profile.category &&
      profile.skills.length &&
      profile.career_years !== null &&
      profile.hourly_rate !== null &&
      profile.portfolio_url,
  );
}
