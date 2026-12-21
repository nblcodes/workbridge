import { WishketHeader } from "@/components/landing/wishket-header";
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
      `<a href="/notifications"><div class="log-in-section body-2 text900">알림${unread > 0 ? ` ${unread}` : ""}</div></a>`,
      user.profile.role === "client"
        ? `<a href="/me/projects"><div class="log-in-section body-2 text900">내 프로젝트</div></a>`
        : "",
      user.profile.role === "freelancer"
        ? `<a href="/me/applications"><div class="log-in-section body-2 text900">내 지원</div></a>`
        : "",
      `<a href="/me/profile"><div class="log-in-section body-2 text900">${escapeHtml(user.profile.name ?? "내 프로필")}</div></a>`,
      `<button type="button" class="sign-up-button body-2-medium" data-logout>로그아웃</button>`,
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
    <WishketHeader
      html={html}
      user={
        user
          ? { name: user.profile.name ?? "내 프로필", role: user.profile.role, unread }
          : null
      }
    />
  );

  if (embedded) return header;
  return <div className="wk-root">{header}</div>;
}
