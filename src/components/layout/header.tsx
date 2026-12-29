import { WishketHeader } from "@/components/landing/wishket-header";
import { NotificationLive } from "@/components/notifications/notification-live";
import { unreadCount } from "@/lib/data";
import { getSessionUser } from "@/lib/session";
import { readWishketMarkup } from "@/lib/wishket-markup";

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export async function Header({ embedded = false }: { embedded?: boolean }) {
  const user = await getSessionUser();
  const unread = user ? await unreadCount(user.id) : 0;
  let html = readWishketMarkup("header");

  if (user) {
    const links = [
      `<a href="/notifications"><div class="log-in-section body-2 text900" data-unread-count>알림${unread > 0 ? ` ${unread}` : ""}</div></a>`,
      `<div class="user-dropdown"><button type="button" class="user-dropdown-trigger body-2 text900" aria-haspopup="true"><span>${escapeHtml(user.profile.name ?? "내 계정")}</span></button><div class="user-dropdown-menu">`,
      user.profile.role === "client"
        ? `<a href="/me/projects">내 프로젝트</a>`
        : "",
      user.profile.role === "freelancer"
        ? `<a href="/me/recommendations">AI 맞춤 추천</a><a href="/me/applications">내 지원</a>`
        : "",
      user.profile.role === "freelancer"
        ? `<a href="/me/bookmarks">북마크</a>`
        : "",
      `<a href="/contracts">계약</a>`,
      `<a href="/payments/history">결제 내역</a>`,
      user.profile.role ? "" : `<a href="/onboarding/role">역할 선택</a>`,
      `<a href="/me/profile">내 프로필</a>`,
      `<button type="button" data-logout>로그아웃</button>`,
      `</div></div>`,
    ]
      .filter(Boolean)
      .join(" ");
    const start = html.indexOf('<div class="right-nav">');
    const end = html.indexOf('<div class="dropdown-nav-container"');
    if (start >= 0 && end > start) {
      html = `${html.slice(0, start)}<div class="right-nav"><div class="header-user-menu">${links}</div></div></div>${html.slice(end)}`;
    }
  }

  const header = (
    <>
      <WishketHeader
        html={html}
        user={
          user
            ? { name: user.profile.name ?? "내 프로필", role: user.profile.role, unread }
            : null
        }
      />
      <NotificationLive enabled={Boolean(user)} />
    </>
  );

  if (embedded) return header;
  return <div className="wk-root">{header}</div>;
}
