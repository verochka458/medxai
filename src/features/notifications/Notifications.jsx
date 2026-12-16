import { Bell, CheckCheck } from "lucide-react";
import { useWorkspace } from "../../app/WorkspaceProvider";
import { Empty } from "../../shared/ui";
export function Notifications() {
  const { notifications, mutate, busy } = useWorkspace();
  return (
    <>
      <div className="section-intro">
        <div>
          <h1>Research activity</h1>
          <p>Experiment records and research workflow updates.</p>
        </div>
        <button
          className="button secondary"
          disabled={busy || notifications.every((n) => n.read)}
          onClick={() => mutate("notifications", "PATCH")}
        >
          <CheckCheck size={17} />
          Mark all as read
        </button>
      </div>
      <div className="panel">
        {notifications.map((n) => (
          <article
            className={"notification " + (!n.read ? "unread" : "")}
            key={n.id}
          >
            <span className="notification-icon">
              <Bell size={18} />
            </span>
            <div>
              <strong>{n.message}</strong>
              <p>{new Date(n.createdAt).toLocaleString("en-US")}</p>
            </div>
            {!n.read && <span className="unread-dot" aria-label="Unread" />}
          </article>
        ))}
        {!notifications.length && <Empty title="No notifications yet" />}
      </div>
    </>
  );
}
