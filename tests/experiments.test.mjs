import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApp } from "../server/index.mjs";
test("experiment API validates provenance, derives metrics, persists and deletes runs", async () => {
  const dir = mkdtempSync(join(tmpdir(), "medxai-")),
    dataFile = join(dir, "data.json");
  let server = createApp({ dataFile, delay: 0 });
  const start = () => new Promise((r) => server.listen(0, "127.0.0.1", r));
  const stop = () => {
    server.closeAllConnections();
    return new Promise((r) => server.close(r));
  };
  await start();
  let base = `http://127.0.0.1:${server.address().port}/api/`;
  async function call(path, method = "GET", body) {
    const response = await fetch(base + path, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    return { status: response.status, data: await response.json() };
  }
  const run = {
    caseName: "Synthetic test",
    modelName: "Logistic intensity baseline (not DL)",
    imageSource: "synthetic",
    resultSource: "baseline",
    width: 16,
    height: 16,
    threshold: 0.5,
    metrics: { tp: 10, fp: 5, fn: 5, dice: 1 },
    method: "IG",
    scalarTarget: "Mean probability",
    baseline: "Black",
  };
  try {
    assert.equal((await call("experiments")).data.length, 0);
    assert.equal(
      (await call("experiments", "POST", { ...run, threshold: 2 })).status,
      400,
    );
    assert.equal(
      (
        await call("experiments", "POST", {
          ...run,
          metrics: { tp: 999, fp: 0, fn: 0 },
        })
      ).status,
      400,
    );
    const saved = await call("experiments", "POST", run);
    assert.equal(saved.status, 201);
    assert.equal(saved.data.metrics.dice, 2 / 3);
    assert.equal(saved.data.metrics.iou, 0.5);
    assert.ok(
      (await call("notifications")).data.some((n) =>
        n.message.includes("Experiment recorded"),
      ),
    );
    await stop();
    server = createApp({ dataFile, delay: 0 });
    await start();
    base = `http://127.0.0.1:${server.address().port}/api/`;
    assert.equal((await call("experiments")).data[0].id, saved.data.id);
    const noReference = await call("experiments", "POST", {
      ...run,
      metrics: null,
    });
    assert.equal(noReference.data.metrics, null);
    assert.equal(
      (await call(`experiments/${saved.data.id}`, "DELETE")).status,
      200,
    );
    assert.equal((await call("experiments/missing", "DELETE")).status, 404);
  } finally {
    await stop();
    rmSync(dir, { recursive: true, force: true });
  }
});
