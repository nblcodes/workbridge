import { readAllNotificationsAction, readNotificationAction } from "@/app/actions";
import { listNotifications } from "@/lib/data";
import { formatDateTime } from "@/lib/format";
import { getSessionUser } from "@/lib/session";
import { redirect } from "next/navigation";

export default async function NotificationsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/notifications");
  const items = await listNotifications(user.id);
  return (
    <main className="page">
      <div className="container">
        <div className="toolbar">
          <h1 className="page-title">알림</h1>
          <form action={readAllNotificationsAction}>
            <button className="btn-line" type="submit">
              모두 읽음
            </button>
          </form>
        </div>
        <div className="project-list">
          {items.length === 0 ? <p className="muted">알림이 없습니다.</p> : null}
          {items.map((item) => (
            <form className="panel" action={readNotificationAction} key={item.id}>
              <input type="hidden" name="id" value={item.id} />
              <button type="submit" style={{ background: "none", border: 0, textAlign: "left", width: "100%" }}>
                <b>{item.title}</b>
                {!item.read_at ? <span className="badge">새 알림</span> : null}
                <p>{item.body}</p>
                <p className="muted">{formatDateTime(item.created_at)}</p>
              </button>
            </form>
          ))}
        </div>
      </div>
    </main>
  );
}
