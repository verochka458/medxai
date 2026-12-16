import { useState } from "react";
import {
  LayoutDashboard,
  FolderKanban,
  ListTodo,
  ChartNoAxesCombined,
  Bell,
  Settings as SettingsIcon,
  RefreshCw,
  ArrowUpRight,
  Menu,
  X,
  TriangleAlert,
  ScanLine,
  FlaskConical,
  BookOpen,
} from "lucide-react";
import { useWorkspace } from "./WorkspaceProvider";
import { Dashboard } from "../features/dashboard/Dashboard";
import { Tasks } from "../features/tasks/Tasks";
import { Projects } from "../features/projects/Projects";
import { Segmentation } from "../features/segmentation/Segmentation";
import { Experiments } from "../features/experiments/Experiments";
import { Method } from "../features/method/Method";
import { Notifications } from "../features/notifications/Notifications";
import { Settings } from "../features/settings/Settings";
const links = [
  ["dashboard", "Overview", LayoutDashboard],
  ["segmentation", "Segmentation", ScanLine],
  ["experiments", "Experiments", FlaskConical],
  ["projects", "Research projects", FolderKanban],
  ["tasks", "Research tasks", ListTodo],
  ["method", "Method & evidence", BookOpen],
  ["notifications", "Activity", Bell],
  ["settings", "Settings", SettingsIcon],
];
export function App() {
  const [page, setPage] = useState("dashboard");
  const [mobile, setMobile] = useState(false);
  const {
    profile,
    notifications,
    phase,
    error,
    busy,
    mutationError,
    clearError,
    reload,
  } = useWorkspace();
  const unread = notifications.filter((n) => !n.read).length;
  function navigate(p) {
    setPage(p);
    setMobile(false);
  }
  return (
    <div className="app">
      <aside className={mobile ? "sidebar open" : "sidebar"}>
        <a
          className="brand"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            navigate("dashboard");
          }}
        >
          <span className="brand-icon">
            m<span>x</span>
          </span>
          medxai<span className="brand-dot">.</span>
        </a>
        <div className="workspace-switch">
          <span className="workspace-icon">M</span>
          <div>
            <strong>Medical imaging lab</strong>
            <small>Explainable segmentation</small>
          </div>
          <span>⌄</span>
        </div>
        <span className="nav-label">RESEARCH WORKSPACE</span>
        <nav aria-label="Main navigation">
          {links.map(([id, label, Icon]) => (
            <button
              key={id}
              aria-current={page === id ? "page" : undefined}
              className={page === id ? "nav-item active" : "nav-item"}
              onClick={() => navigate(id)}
            >
              <Icon size={19} />
              {label}
              {id === "notifications" && unread > 0 && (
                <span className="nav-count">{unread}</span>
              )}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="tip">
            <span>✧</span>
            <strong>Make predictions inspectable.</strong>
            <p>
              Segmentation and explanation.
              <br />
              Evidence before conclusions.
            </p>
            <button onClick={() => navigate("method")}>
              Explore the method <ArrowUpRight size={15} />
            </button>
          </div>
          <div className="sidebar-profile">
            <span className="avatar">
              {profile?.name
                .split(" ")
                .map((x) => x[0])
                .slice(0, 2)
                .join("") || "MX"}
            </span>
            <div>
              <strong>{profile?.name || "Loading…"}</strong>
              <small>{profile?.role || "Your workspace"}</small>
            </div>
          </div>
        </div>
      </aside>
      {mobile && (
        <button
          className="scrim"
          aria-label="Close menu"
          onClick={() => setMobile(false)}
        />
      )}
      <div className="main">
        <header className="topbar">
          <div>
            <button
              className="icon-button mobile-menu"
              aria-label="Toggle menu"
              onClick={() => setMobile(!mobile)}
            >
              {mobile ? <X size={20} /> : <Menu size={20} />}
            </button>
            <span className="breadcrumb">
              Workspace <span>/</span>{" "}
              <strong>{links.find((l) => l[0] === page)[1]}</strong>
            </span>
          </div>
          <div className="top-actions">
            <span className="demo-pill">
              <i />
              Research demo
            </span>
            <button
              className="icon-button"
              title="Refresh data"
              aria-label="Refresh data"
              disabled={busy || phase === "loading"}
              onClick={() => reload()}
            >
              <RefreshCw size={17} />
            </button>
            <button
              className="icon-button notification-bell"
              aria-label="Open notifications"
              onClick={() => navigate("notifications")}
            >
              <Bell size={19} />
              {unread > 0 && <i />}
            </button>
            <button
              className="avatar"
              aria-label="Open profile"
              onClick={() => navigate("settings")}
            >
              {profile?.name.slice(0, 1) || "T"}
            </button>
          </div>
        </header>
        <main id="main-content" className="content">
          <div className="mutation-alert" hidden={!mutationError} role="alert">
            <TriangleAlert size={18} />
            <span>{mutationError}</span>
            <button
              className="icon-button"
              aria-label="Dismiss error"
              onClick={clearError}
            >
              <X size={17} />
            </button>
          </div>
          {phase === "loading" ? (
            <div className="loading" role="status">
              <div className="spinner" />
              <h2>Getting your workspace ready…</h2>
              <p>Loading research projects, experiments and activity.</p>
            </div>
          ) : phase === "error" ? (
            <div className="error-state" role="alert">
              <TriangleAlert size={35} />
              <h1>We couldn’t load your workspace</h1>
              <p>{error}</p>
              <button className="button" onClick={() => reload()}>
                Try again
              </button>
            </div>
          ) : page === "dashboard" ? (
            <Dashboard navigate={navigate} />
          ) : page === "tasks" ? (
            <Tasks />
          ) : page === "projects" ? (
            <Projects />
          ) : page === "segmentation" ? (
            <Segmentation />
          ) : page === "experiments" ? (
            <Experiments />
          ) : page === "method" ? (
            <Method />
          ) : page === "notifications" ? (
            <Notifications />
          ) : (
            <Settings />
          )}
          <footer>
            <span>
              MedXAI <span>·</span> Explainable segmentation research prototype.
            </span>
            <button
              disabled={busy || phase === "loading"}
              onClick={() => reload(true)}
            >
              Test API error
            </button>
          </footer>
        </main>
      </div>
    </div>
  );
}
