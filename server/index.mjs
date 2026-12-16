import http from "node:http";
import {
  readFileSync,
  writeFileSync,
  existsSync,
  mkdirSync,
  renameSync,
} from "node:fs";
import { dirname, resolve, extname, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import { makeSeed } from "./seed.mjs";
const here = dirname(fileURLToPath(import.meta.url));
export function createApp({
  dataFile = resolve(here, "data.json"),
  delay = 350,
} = {}) {
  let db = existsSync(dataFile)
    ? JSON.parse(readFileSync(dataFile, "utf8"))
    : makeSeed();
  db.experiments ??= [];
  function save() {
    mkdirSync(dirname(dataFile), { recursive: true });
    writeFileSync(dataFile + ".tmp", JSON.stringify(db, null, 2));
    renameSync(dataFile + ".tmp", dataFile);
  }
  function notice(message) {
    db.notifications.unshift({
      id: randomUUID(),
      message,
      read: false,
      createdAt: new Date().toISOString(),
    });
    db.notifications = db.notifications.slice(0, 100);
  }
  const fail = (status, message) =>
    Object.assign(new Error(message), { status });
  const required = (v, label, max = 120) => {
    if (typeof v !== "string" || !v.trim() || v.trim().length > max)
      throw fail(400, `${label} is required (maximum ${max} characters).`);
    return v.trim();
  };
  function validateTask(b) {
    required(b.title, "Title");
    if (!db.projects.some((p) => p.id === b.projectId))
      throw fail(400, "Select an existing project.");
    if (!["todo", "in-progress", "done"].includes(b.status))
      throw fail(400, "Invalid status.");
    if (!["low", "medium", "high"].includes(b.priority))
      throw fail(400, "Invalid priority.");
    if (
      b.due &&
      (!/^\d{4}-\d{2}-\d{2}$/.test(b.due) ||
        !Number.isFinite(Date.parse(b.due)) ||
        new Date(b.due).toISOString().slice(0, 10) !== b.due)
    )
      throw fail(400, "Invalid due date.");
  }
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    const json = (status, body) => {
      res.writeHead(status, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      });
      res.end(JSON.stringify(body));
    };
    try {
      if (!url.pathname.startsWith("/api/")) {
        if (req.method !== "GET")
          return json(405, { message: "Method not allowed" });
        const root = resolve(here, "../dist");
        let path = resolve(root, "." + decodeURIComponent(url.pathname));
        if (path !== root && !path.startsWith(root + sep))
          return json(403, { message: "Forbidden" });
        if (!extname(path)) path = resolve(root, "index.html");
        if (!existsSync(path))
          return json(404, { message: "Build the app first: npm run build" });
        const types = {
          ".html": "text/html",
          ".js": "application/javascript",
          ".css": "text/css",
          ".svg": "image/svg+xml",
        };
        res.writeHead(200, {
          "Content-Type": types[extname(path)] || "application/octet-stream",
        });
        return res.end(readFileSync(path));
      }
      await new Promise((r) => setTimeout(r, delay));
      if (url.searchParams.get("fail") === "1")
        throw fail(503, "Simulated service outage. Retry to reconnect.");
      const [, , resource, id] = url.pathname.split("/");
      if (
        ![
          "tasks",
          "projects",
          "profile",
          "notifications",
          "experiments",
        ].includes(resource)
      )
        throw fail(404, "Resource not found.");
      if (req.method === "GET" && !id) return json(200, db[resource]);
      let raw = "";
      for await (const chunk of req) {
        raw += chunk;
        if (raw.length > 16000) throw fail(413, "Request too large.");
      }
      let b = {};
      if (raw) {
        try {
          b = JSON.parse(raw);
        } catch {
          throw fail(400, "Invalid JSON");
        }
      }
      if (!b || typeof b !== "object" || Array.isArray(b))
        throw fail(400, "JSON body must be an object.");
      if (resource === "experiments") {
        if (req.method === "POST" && !id) {
          const caseName = required(b.caseName, "Case name", 120);
          const modelName = required(b.modelName, "Model name", 120);
          if (
            !["synthetic", "local"].includes(b.imageSource) ||
            !["baseline", "imported"].includes(b.resultSource)
          )
            throw fail(400, "Invalid result provenance.");
          if (
            !Number.isFinite(b.threshold) ||
            b.threshold < 0 ||
            b.threshold > 1
          )
            throw fail(400, "Threshold must be in [0, 1].");
          if (
            ![b.width, b.height].every(
              (v) => Number.isInteger(v) && v >= 1 && v <= 256,
            )
          )
            throw fail(400, "Invalid image dimensions.");
          let metrics = null;
          if (b.metrics !== null) {
            const m = b.metrics;
            if (
              !m ||
              ![m.tp, m.fp, m.fn].every((n) => Number.isInteger(n) && n >= 0) ||
              m.tp + m.fp + m.fn > b.width * b.height
            )
              throw fail(400, "Invalid confusion counts.");
            const { tp, fp, fn } = m;
            metrics = {
              dice: 2 * tp + fp + fn ? (2 * tp) / (2 * tp + fp + fn) : 1,
              iou: tp + fp + fn ? tp / (tp + fp + fn) : 1,
              precision: tp + fp ? tp / (tp + fp) : null,
              recall: tp + fn ? tp / (tp + fn) : null,
              tp,
              fp,
              fn,
            };
          }
          const experiment = {
            id: randomUUID(),
            caseName,
            modelName,
            imageSource: b.imageSource,
            resultSource: b.resultSource,
            width: b.width,
            height: b.height,
            threshold: b.threshold,
            metrics,
            method: required(b.method, "Explanation method", 300),
            scalarTarget: required(b.scalarTarget, "Scalar target", 300),
            baseline: required(b.baseline, "Baseline", 300),
            createdAt: new Date().toISOString(),
          };
          db.experiments.unshift(experiment);
          notice(`Experiment recorded: ${caseName}`);
          save();
          return json(201, experiment);
        }
        if (req.method === "DELETE" && id) {
          if (!db.experiments.some((e) => e.id === id))
            throw fail(404, "Experiment not found.");
          db.experiments = db.experiments.filter((e) => e.id !== id);
          save();
          return json(200, { ok: true });
        }
      }
      if (resource === "tasks") {
        if (req.method === "POST" && !id) {
          validateTask(b);
          const task = {
            id: randomUUID(),
            title: b.title.trim(),
            projectId: b.projectId,
            status: b.status,
            priority: b.priority,
            due: b.due || "",
          };
          db.tasks.push(task);
          notice(`Task created: ${task.title}`);
          save();
          return json(201, task);
        }
        const task = db.tasks.find((t) => t.id === id);
        if (!task) throw fail(404, "Task not found.");
        if (req.method === "PATCH") {
          const next = { ...task, ...b, id: task.id };
          validateTask(next);
          Object.assign(task, {
            title: next.title.trim(),
            projectId: next.projectId,
            status: next.status,
            priority: next.priority,
            due: next.due || "",
          });
          notice(`Task updated: ${task.title}`);
          save();
          return json(200, task);
        }
        if (req.method === "DELETE") {
          db.tasks = db.tasks.filter((t) => t.id !== id);
          notice(`Task deleted: ${task.title}`);
          save();
          return json(200, { ok: true });
        }
      }
      if (resource === "projects") {
        if (req.method === "POST" && !id) {
          const project = {
            id: randomUUID(),
            name: required(b.name, "Project name", 60),
            description:
              typeof b.description === "string"
                ? b.description.trim().slice(0, 300)
                : "",
            color: /^#[0-9a-f]{6}$/i.test(b.color) ? b.color : "#7161ef",
          };
          db.projects.push(project);
          notice(`Project created: ${project.name}`);
          save();
          return json(201, project);
        }
        if (req.method === "DELETE" && id) {
          if (!db.projects.some((p) => p.id === id))
            throw fail(404, "Project not found.");
          if (db.tasks.some((t) => t.projectId === id))
            throw fail(409, "Delete or move this project’s tasks first.");
          db.projects = db.projects.filter((p) => p.id !== id);
          save();
          return json(200, { ok: true });
        }
      }
      if (resource === "profile" && req.method === "PATCH" && !id) {
        const name = required(b.name, "Name", 60);
        const email = required(b.email, "Email", 120);
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
          throw fail(400, "Enter a valid email.");
        if (
          !Number.isInteger(Number(b.weeklyGoal)) ||
          Number(b.weeklyGoal) < 1 ||
          Number(b.weeklyGoal) > 100
        )
          throw fail(400, "Weekly goal must be between 1 and 100.");
        db.profile = {
          name,
          email,
          role: typeof b.role === "string" ? b.role.trim().slice(0, 80) : "",
          weeklyGoal: Number(b.weeklyGoal),
        };
        save();
        return json(200, db.profile);
      }
      if (resource === "notifications" && req.method === "PATCH" && !id) {
        db.notifications.forEach((n) => (n.read = true));
        save();
        return json(200, db.notifications);
      }
      throw fail(405, "Method not allowed.");
    } catch (e) {
      json(e.status || 500, {
        message: e.status ? e.message : "Internal server error.",
      });
    }
  });
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const port = Number(process.env.PORT || 3001);
  createApp().listen(port, "127.0.0.1", () =>
    console.log(`MedXAI API / production app: http://127.0.0.1:${port}`),
  );
}
