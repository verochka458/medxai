import {
  ArrowUpRight,
  ScanLine,
  FlaskConical,
  FolderKanban,
  CheckCheck,
} from "lucide-react";
import { useWorkspace } from "../../app/WorkspaceProvider";
import { useImaging } from "../segmentation/ImagingProvider";
import { ImagePanel } from "../segmentation/ImagePanel";
export function Dashboard({ navigate }) {
  const { projects, tasks, experiments } = useWorkspace();
  const { frame, mask } = useImaging();
  return (
    <>
      <div className="section-intro">
        <div>
          <div className="eyebrow">DISSERTATION RESEARCH WORKSPACE</div>
          <h1>Explainable medical segmentation</h1>
          <p>From pixel-level predictions to inspectable model evidence.</p>
        </div>
        <button className="button" onClick={() => navigate("segmentation")}>
          <ScanLine size={17} />
          Open workbench
        </button>
      </div>
      <div className="metrics">
        {[
          [
            ScanLine,
            "Available phantoms",
            3,
            "Deterministic synthetic samples",
            "purple",
          ],
          [
            FlaskConical,
            "Recorded runs",
            experiments.length,
            "No seeded performance results",
            "blue",
          ],
          [
            FolderKanban,
            "Research tracks",
            projects.length,
            "Method, evaluation and explainability",
            "green",
          ],
          [
            CheckCheck,
            "Research tasks done",
            tasks.filter((t) => t.status === "done").length,
            `${tasks.length} total research tasks`,
            "orange",
          ],
        ].map(([Icon, label, value, note, color]) => (
          <div className="metric" key={label}>
            <div className="metric-top">
              <span>{label}</span>
              <span className={`metric-icon ${color}`}>
                <Icon size={18} />
              </span>
            </div>
            <strong>{value}</strong>
            <small>{note}</small>
          </div>
        ))}
      </div>
      <div className="research-home-grid">
        <div className="panel preview-scan">
          <ImagePanel
            frame={frame}
            mask={mask}
            mode="mask"
            title="Current segmentation preview"
          />
          <button
            className="text-button"
            onClick={() => navigate("segmentation")}
          >
            Inspect image and explanation <ArrowUpRight size={16} />
          </button>
        </div>
        <div className="panel research-roadmap">
          <h2>Research pipeline</h2>
          {[
            [
              "01",
              "Prepare and inspect",
              "Use synthetic phantoms or load a local raster image.",
            ],
            [
              "02",
              "Segment and quantify",
              "Inspect predictions, adjust threshold and calculate reference overlap.",
            ],
            [
              "03",
              "Explain the prediction",
              "Inspect Integrated Gradients of the demo baseline or import external attributions.",
            ],
            [
              "04",
              "Record and compare",
              "Save run metadata and metrics; keep provenance visible.",
            ],
          ].map(([n, t, d]) => (
            <div className="roadmap-row" key={n}>
              <span>{n}</span>
              <div>
                <h3>{t}</h3>
                <p>{d}</p>
              </div>
            </div>
          ))}
          <div className="research-note compact">
            <strong>Frontend prototype + analytical baseline</strong>
            <span>
              U-Net training and clinical validation are future research work,
              not results of this demonstration.
            </span>
          </div>
        </div>
      </div>
    </>
  );
}
