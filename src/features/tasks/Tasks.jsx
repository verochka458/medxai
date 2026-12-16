import { useState } from "react";
import { Search, Plus, Pencil, Trash2, Check } from "lucide-react";
import { useWorkspace } from "../../app/WorkspaceProvider";
import { filterTasks } from "../../shared/analytics";
import { Empty, statusLabels } from "../../shared/ui";
import { TaskForm } from "./TaskForm";
export function TaskList({ tasks, compact = false, onEdit }) {
  const { projects, mutate, busy } = useWorkspace();
  return (
    <div className="task-list">
      {tasks.map((t) => {
        const p = projects.find((p) => p.id === t.projectId);
        return (
          <div className="task-row" key={t.id}>
            <button
              className={"check " + (t.status === "done" ? "checked" : "")}
              disabled={busy}
              aria-label={`${t.status === "done" ? "Reopen" : "Complete"} ${t.title}`}
              onClick={() =>
                mutate(`tasks/${t.id}`, "PATCH", {
                  status: t.status === "done" ? "todo" : "done",
                })
              }
            >
              {t.status === "done" && <Check size={13} />}
            </button>
            <div className="task-title">
              <strong className={t.status === "done" ? "completed" : ""}>
                {t.title}
              </strong>
              <span>
                <i style={{ background: p?.color }} />
                {p?.name || "Unknown project"}
              </span>
            </div>
            <span className={"badge " + t.priority}>{t.priority}</span>
            <span className={"status " + t.status}>
              {statusLabels[t.status]}
            </span>
            {!compact && (
              <span className="due">
                {t.due
                  ? new Date(t.due + "T12:00:00").toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })
                  : "No date"}
              </span>
            )}
            <button
              className="icon-button"
              onClick={() => onEdit(t)}
              aria-label={`Edit ${t.title}`}
            >
              <Pencil size={15} />
            </button>
            {!compact && (
              <button
                className="icon-button danger"
                disabled={busy}
                aria-label={`Delete ${t.title}`}
                onClick={() => {
                  if (window.confirm(`Delete “${t.title}”?`))
                    mutate(`tasks/${t.id}`, "DELETE");
                }}
              >
                <Trash2 size={15} />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
export function Tasks() {
  const { tasks, projects } = useWorkspace();
  const [filters, setFilters] = useState({
    search: "",
    status: "all",
    project: "all",
    priority: "all",
  });
  const [editing, setEditing] = useState(null);
  const items = filterTasks(tasks, filters);
  const select = (name) => ({
    value: filters[name],
    onChange: (e) => setFilters({ ...filters, [name]: e.target.value }),
  });
  return (
    <>
      <div className="section-intro">
        <div>
          <h1>Research tasks</h1>
          <p>
            Track dataset preparation, experiments and dissertation milestones.
          </p>
        </div>
        <button
          className="button"
          disabled={!projects.length}
          onClick={() => setEditing({})}
        >
          <Plus size={17} />
          New task
        </button>
      </div>
      <div className="panel">
        <div className="filters">
          <div className="search">
            <Search size={17} />
            <input
              aria-label="Search tasks"
              placeholder="Search tasks…"
              {...select("search")}
            />
          </div>
          <select aria-label="Filter by project" {...select("project")}>
            <option value="all">All projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <select aria-label="Filter by status" {...select("status")}>
            <option value="all">All statuses</option>
            {Object.entries(statusLabels).map(([v, l]) => (
              <option value={v} key={v}>
                {l}
              </option>
            ))}
          </select>
          <select aria-label="Filter by priority" {...select("priority")}>
            <option value="all">All priorities</option>
            {["high", "medium", "low"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </div>
        <div className="panel-title">
          <h2>
            All tasks <span className="count">{items.length}</span>
          </h2>
        </div>
        {items.length ? (
          <TaskList tasks={items} onEdit={setEditing} />
        ) : (
          <Empty
            title="No matching tasks"
            text={
              projects.length
                ? "Try another filter, or create a task."
                : "Create a project first, then add tasks."
            }
          />
        )}
      </div>
      {editing && (
        <TaskForm
          task={editing.id ? editing : null}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
