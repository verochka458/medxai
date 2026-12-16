export async function request(path, options = {}) {
  const response = await fetch(`/api/${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...options.headers },
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body.message || "Request failed.");
  return body;
}
export const api = {
  snapshot: async (fail = false) => {
    const [tasks, projects, profile, notifications, experiments] =
      await Promise.all(
        [
          "tasks" + (fail ? "?fail=1" : ""),
          "projects",
          "profile",
          "notifications",
          "experiments",
        ].map((p) => request(p)),
      );
    return { tasks, projects, profile, notifications, experiments };
  },
  mutate: (path, method, body) =>
    request(path, { method, ...(body ? { body: JSON.stringify(body) } : {}) }),
};
