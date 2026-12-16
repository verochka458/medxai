import { useState } from "react";
import { Download, Trash2, FlaskConical } from "lucide-react";
import { useWorkspace } from "../../app/WorkspaceProvider";
import { Empty } from "../../shared/ui";
const pct = (n) => (n == null ? "N/A" : `${(n * 100).toFixed(1)}%`);
export function Experiments() {
  const { experiments, mutate, busy } = useWorkspace();
  const [source, setSource] = useState("all");
  const runs = experiments.filter(
    (e) => source === "all" || e.resultSource === source,
  );
  function exportRuns() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(runs, null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "medxai-experiments.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <>
      <div className="section-intro">
        <div>
          <div className="eyebrow">REPRODUCIBLE RECORDS</div>
          <h1>Experiments</h1>
          <p>
            Compare recorded cases and thresholds, with model provenance
            attached.
          </p>
        </div>
        <button
          className="button secondary"
          disabled={!runs.length}
          onClick={exportRuns}
        >
          <Download size={16} />
          Export records
        </button>
      </div>
      <div className="panel">
        <div className="panel-title">
          <h2>
            Saved runs <span className="count">{runs.length}</span>
          </h2>
          <select
            aria-label="Filter experiment source"
            value={source}
            onChange={(e) => setSource(e.target.value)}
          >
            <option value="all">All result sources</option>
            <option value="baseline">Analytical baseline</option>
            <option value="imported">Imported model result</option>
          </select>
        </div>
        {runs.length ? (
          <div className="experiment-scroll">
            <table className="experiment-table">
              <thead>
                <tr>
                  <th>Case / model</th>
                  <th>Source</th>
                  <th>Threshold</th>
                  <th>Dice</th>
                  <th>IoU</th>
                  <th>Recorded</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {runs.map((e) => (
                  <tr key={e.id}>
                    <td>
                      <strong>{e.caseName}</strong>
                      <small>{e.modelName}</small>
                      <small>
                        {e.method} · {e.width}×{e.height}
                      </small>
                    </td>
                    <td>
                      <span className="source-tag">{e.resultSource}</span>
                      <small>{e.imageSource}</small>
                    </td>
                    <td>{e.threshold.toFixed(2)}</td>
                    <td>{pct(e.metrics?.dice)}</td>
                    <td>{pct(e.metrics?.iou)}</td>
                    <td>{new Date(e.createdAt).toLocaleString("en-GB")}</td>
                    <td>
                      <button
                        className="icon-button danger"
                        disabled={busy}
                        aria-label={`Delete run ${e.id}`}
                        onClick={() => {
                          if (
                            window.confirm(
                              "Delete this saved experiment record?",
                            )
                          )
                            mutate(`experiments/${e.id}`, "DELETE");
                        }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty
            title="No experiments recorded"
            text="Open Segmentation, inspect a sample and select Save run."
          />
        )}
      </div>
      <div className="research-note">
        <FlaskConical size={20} />
        <span>
          Rows represent individual runs at the displayed image resolution. They
          are not independent test-cohort estimates. Do not compare aggregate
          model quality across different cases or reference annotations.
        </span>
      </div>
    </>
  );
}
