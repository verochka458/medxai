import test from "node:test";
import assert from "node:assert/strict";
import { summarize, filterTasks } from "../src/shared/analytics.js";
import { reducer, initialState } from "../src/app/store.js";
test("summary handles an empty dataset without division by zero", () => {
  assert.deepEqual(summarize([]), {
    total: 0,
    done: 0,
    active: 0,
    overdue: 0,
    completion: 0,
  });
});
test("summary excludes completed overdue tasks", () => {
  const s = summarize([
    { status: "done", due: "2000-01-01" },
    { status: "in-progress", due: "2000-01-01" },
    { status: "todo", due: "" },
  ]);
  assert.equal(s.overdue, 1);
  assert.equal(s.completion, 33);
  assert.equal(s.active, 1);
});
test("filters combine search, status, project and priority", () => {
  const tasks = [
    { title: "Design API", status: "todo", projectId: "a", priority: "high" },
    { title: "Design UI", status: "done", projectId: "b", priority: "low" },
  ];
  assert.equal(
    filterTasks(tasks, {
      search: "DESIGN",
      status: "todo",
      project: "a",
      priority: "high",
    }).length,
    1,
  );
  assert.equal(filterTasks(tasks, { search: "absent" }).length, 0);
});
test("failed load preserves existing data and can recover", () => {
  const data = {
    tasks: [{ id: "t1" }],
    projects: [],
    profile: { name: "A" },
    notifications: [],
  };
  const ready = reducer(initialState, { type: "loaded", data });
  const failed = reducer(reducer(ready, { type: "load" }), {
    type: "failed",
    message: "Offline",
  });
  assert.equal(failed.tasks.length, 1);
  assert.equal(failed.phase, "error");
  assert.equal(reducer(failed, { type: "loaded", data }).error, null);
});
test("failed mutation clears busy without losing data", () => {
  const s = reducer(
    { ...initialState, tasks: [{ id: "t" }] },
    { type: "saving" },
  );
  const f = reducer(s, { type: "saveFailed", message: "Conflict" });
  assert.equal(f.busy, false);
  assert.equal(f.tasks.length, 1);
  assert.equal(f.mutationError, "Conflict");
});
