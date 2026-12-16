import { useState } from "react";
import { Plus, Trash2, Folder } from "lucide-react";
import { useWorkspace } from "../../app/WorkspaceProvider";
import { summarize } from "../../shared/analytics";
import { Modal, Empty } from "../../shared/ui";
export function Projects() {
  const { projects, tasks, mutate, busy, mutationError } = useWorkspace();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    name: "",
    description: "",
    color: "#7161ef",
  });
  async function submit(e) {
    e.preventDefault();
    if (await mutate("projects", "POST", form)) {
      setOpen(false);
      setForm({ name: "", description: "", color: "#7161ef" });
    }
  }
  return (
    <>
      <div className="section-intro">
        <div>
          <h1>Research projects</h1>
          <p>Organize segmentation, explainability and evaluation work.</p>
        </div>
        <button className="button" onClick={() => setOpen(true)}>
          <Plus size={17} />
          New project
        </button>
      </div>
      <div className="project-grid">
        {projects.map((p) => {
          const s = summarize(tasks.filter((t) => t.projectId === p.id));
          return (
            <article className="panel project-full" key={p.id}>
              <div className="project-card-top">
                <div
                  className="project-mark"
                  style={{ color: p.color, background: p.color + "18" }}
                >
                  <Folder size={23} />
                </div>
                <button
                  className="icon-button danger"
                  aria-label={`Delete ${p.name}`}
                  disabled={busy}
                  onClick={() => {
                    if (
                      window.confirm(
                        `Delete project “${p.name}”? Projects with tasks cannot be deleted.`,
                      )
                    )
                      mutate(`projects/${p.id}`, "DELETE");
                  }}
                >
                  <Trash2 size={16} />
                </button>
              </div>
              <h2>{p.name}</h2>
              <p>{p.description || "No description yet."}</p>
              <div className="progress">
                <i style={{ width: s.completion + "%", background: p.color }} />
              </div>
              <div className="progress-label">
                <span>
                  {s.done} / {s.total} tasks done
                </span>
                <strong>{s.completion}%</strong>
              </div>
              <div className="project-footer">
                <span>{s.active} in progress</span>
                <span>{s.overdue} overdue</span>
              </div>
            </article>
          );
        })}
      </div>
      {!projects.length && <Empty title="No projects yet" />}
      {open && (
        <Modal title="Create a project" onClose={() => setOpen(false)}>
          <form className="form" onSubmit={submit}>
            <label>
              Project name
              <input
                autoFocus
                required
                maxLength={60}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </label>
            <label>
              Description
              <textarea
                maxLength={300}
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
              />
            </label>
            <label>
              Project color
              <input
                type="color"
                value={form.color}
                onChange={(e) => setForm({ ...form, color: e.target.value })}
              />
            </label>
            {mutationError && (
              <p role="alert" className="error-text">
                {mutationError}
              </p>
            )}
            <div className="form-actions">
              <button
                type="button"
                className="button secondary"
                onClick={() => setOpen(false)}
              >
                Cancel
              </button>
              <button className="button" disabled={busy}>
                {busy ? "Creating…" : "Create project"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
