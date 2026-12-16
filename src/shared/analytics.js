export function summarize(tasks) {
  const done = tasks.filter((t) => t.status === "done").length;
  const today = new Date().toISOString().slice(0, 10);
  return {
    total: tasks.length,
    done,
    active: tasks.filter((t) => t.status === "in-progress").length,
    overdue: tasks.filter((t) => t.due && t.due < today && t.status !== "done")
      .length,
    completion: tasks.length ? Math.round((done / tasks.length) * 100) : 0,
  };
}
export function filterTasks(
  tasks,
  { search = "", status = "all", project = "all", priority = "all" } = {},
) {
  return tasks.filter(
    (t) =>
      t.title.toLowerCase().includes(search.toLowerCase()) &&
      (status === "all" || t.status === status) &&
      (project === "all" || t.projectId === project) &&
      (priority === "all" || t.priority === priority),
  );
}
