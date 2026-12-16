import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApp } from "../server/index.mjs";
test("REST lifecycle, validation, failure recovery and persistence", async () => {
  const dir = mkdtempSync(join(tmpdir(), "taskflow-test-"));
  const dataFile = join(dir, "data.json");
  let server = createApp({ dataFile, delay: 0 });
  const listen = () => new Promise((r) => server.listen(0, "127.0.0.1", r));
  const close = () => new Promise((r) => server.close(r));
  await listen();
  let base = `http://127.0.0.1:${server.address().port}/api/`;
  async function call(path, method = "GET", body) {
    const res = await fetch(base + path, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    return { status: res.status, data: await res.json() };
  }
  try {
    assert.equal((await call("tasks?fail=1")).status, 503);
    assert.equal((await call("tasks")).status, 200);
    const p = await call("projects", "POST", {
      name: "Test project",
      description: "Integration test",
      color: "#112233",
    });
    assert.equal(p.status, 201);
    assert.equal(
      (await call("tasks", "POST", { title: "Bad task" })).status,
      400,
    );
    const task = await call("tasks", "POST", {
      title: "Integration task",
      projectId: p.data.id,
      status: "todo",
      priority: "high",
      due: "2030-01-02",
    });
    assert.equal(task.status, 201);
    assert.equal((await call(`projects/${p.data.id}`, "DELETE")).status, 409);
    assert.equal(
      (await call(`tasks/${task.data.id}`, "PATCH", { due: "2030-02-31" }))
        .status,
      400,
    );
    const completed = await call(`tasks/${task.data.id}`, "PATCH", {
      status: "done",
    });
    assert.equal(completed.data.status, "done");
    const profile = await call("profile");
    assert.equal(
      (
        await call("profile", "PATCH", {
          ...profile.data,
          name: "Test Person",
          weeklyGoal: 7,
        })
      ).data.name,
      "Test Person",
    );
    assert.equal(
      (await call("profile", "PATCH", { ...profile.data, email: "invalid" }))
        .status,
      400,
    );
    assert.ok(
      (await call("notifications")).data.some((n) =>
        n.message.includes("Integration task"),
      ),
    );
    await call("notifications", "PATCH");
    assert.ok((await call("notifications")).data.every((n) => n.read));
    await close();
    server = createApp({ dataFile, delay: 0 });
    await listen();
    base = `http://127.0.0.1:${server.address().port}/api/`;
    assert.ok(
      (await call("tasks")).data.some(
        (t) => t.id === task.data.id && t.status === "done",
      ),
    );
    assert.equal((await call(`tasks/${task.data.id}`, "DELETE")).status, 200);
    assert.equal((await call(`projects/${p.data.id}`, "DELETE")).status, 200);
    assert.equal(
      (await call("tasks/missing", "PATCH", { status: "done" })).status,
      404,
    );
  } finally {
    await close();
    rmSync(dir, { recursive: true, force: true });
  }
});
