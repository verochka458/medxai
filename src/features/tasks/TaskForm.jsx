import { useState } from "react";
import { useWorkspace } from "../../app/WorkspaceProvider";
import { Modal } from "../../shared/ui";
export function TaskForm({ task, onClose }) {
  const { projects, mutate, busy, mutationError } = useWorkspace();
  const [form, setForm] = useState(
    task || {
      title: "",
      projectId: projects[0]?.id || "",
      status: "todo",
      priority: "medium",
      due: "",
    },
  );
  const [error, setError] = useState("");
  const field = (name) => ({
    value: form[name],
    onChange: (e) => setForm({ ...form, [name]: e.target.value }),
  });
  async function submit(e) {
    e.preventDefault();
    if (!form.title.trim()) {
      setError("Enter a task title.");
      return;
    }
    if (
      await mutate(
        task ? `tasks/${task.id}` : "tasks",
        task ? "PATCH" : "POST",
        form,
      )
    )
      onClose();
  }
  return (
    <Modal title={task ? "Edit task" : "Create a task"} onClose={onClose}>
      <form onSubmit={submit} className="form">
        <label>
          Task title
          <input
            autoFocus
            required
            maxLength={120}
            placeholder="What needs to be done?"
            {...field("title")}
          />
        </label>
        <label>
          Project
          <select required {...field("projectId")}>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <div className="form-row">
          <label>
            Status
            <select {...field("status")}>
              <option value="todo">To do</option>
              <option value="in-progress">In progress</option>
              <option value="done">Done</option>
            </select>
          </label>
          <label>
            Priority
            <select {...field("priority")}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>
        </div>
        <label>
          Due date
          <input type="date" {...field("due")} />
        </label>
        {(error || mutationError) && (
          <p role="alert" className="error-text">
            {error || mutationError}
          </p>
        )}
        <div className="form-actions">
          <button type="button" className="button secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="button" disabled={busy || !projects.length}>
            {busy ? "Saving…" : task ? "Save changes" : "Create task"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
