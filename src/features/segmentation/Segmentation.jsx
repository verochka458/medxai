import { useState } from "react";
import { Upload, Download, Save, RotateCcw } from "lucide-react";
import { useImaging } from "./ImagingProvider";
import { useWorkspace } from "../../app/WorkspaceProvider";
import {
  createPhantom,
  runBaseline,
  validateResult,
} from "../../shared/segmentation";
import { ImagePanel } from "./ImagePanel";
const percent = (n) =>
  n === null || n === undefined ? "N/A" : `${(n * 100).toFixed(1)}%`;
function download(name, value) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
async function readRaster(file) {
  if (!file || !["image/png", "image/jpeg"].includes(file.type))
    throw new Error("Choose a PNG or JPEG raster image.");
  if (file.size > 10 * 1024 * 1024)
    throw new Error("Image size limit is 10 MB.");
  const bitmap = await createImageBitmap(file);
  if (bitmap.width * bitmap.height > 40_000_000) {
    bitmap.close();
    throw new Error("Image resolution is too large.");
  }
  return bitmap;
}
export function Segmentation() {
  const {
    frame,
    result,
    threshold,
    setThreshold,
    mask,
    metrics,
    selectFrame,
    setResult,
    setReference,
  } = useImaging();
  const { mutate, busy } = useWorkspace();
  const [opacity, setOpacity] = useState(0.65);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [processing, setProcessing] = useState(false);
  const disabled = processing || busy;
  async function uploadImage(file) {
    setError("");
    setMessage("");
    setProcessing(true);
    try {
      const bitmap = await readRaster(file);
      const scale = Math.min(1, 256 / Math.max(bitmap.width, bitmap.height));
      const width = Math.max(1, Math.round(bitmap.width * scale)),
        height = Math.max(1, Math.round(bitmap.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(bitmap, 0, 0, width, height);
      const rgba = ctx.getImageData(0, 0, width, height).data;
      const pixels = Float32Array.from(
        { length: width * height },
        (_, i) =>
          (0.2126 * rgba[i * 4] +
            0.7152 * rgba[i * 4 + 1] +
            0.0722 * rgba[i * 4 + 2]) /
          255,
      );
      selectFrame({
        id: "local",
        name: "Local raster",
        source: "local",
        width,
        height,
        originalWidth: bitmap.width,
        originalHeight: bitmap.height,
        pixels,
        reference: null,
      });
      bitmap.close();
      setMessage(
        "Image loaded locally. Add a matching reference mask to calculate overlap metrics.",
      );
    } catch (e) {
      setError(e.message);
    } finally {
      setProcessing(false);
    }
  }
  async function uploadReference(file) {
    setError("");
    setProcessing(true);
    try {
      const bitmap = await readRaster(file);
      if (
        bitmap.width !== frame.originalWidth ||
        bitmap.height !== frame.originalHeight
      ) {
        bitmap.close();
        throw new Error(
          `Reference must match the original image: ${frame.originalWidth} × ${frame.originalHeight}.`,
        );
      }
      const canvas = document.createElement("canvas");
      canvas.width = frame.width;
      canvas.height = frame.height;
      const ctx = canvas.getContext("2d");
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(bitmap, 0, 0, frame.width, frame.height);
      const rgba = ctx.getImageData(0, 0, frame.width, frame.height).data;
      setReference(
        Uint8Array.from({ length: frame.width * frame.height }, (_, i) =>
          rgba[i * 4] >= 128 ? 1 : 0,
        ),
      );
      bitmap.close();
      setMessage(
        "Reference loaded. White pixels are foreground; black pixels are background.",
      );
    } catch (e) {
      setError(e.message);
    } finally {
      setProcessing(false);
    }
  }
  async function uploadResult(file) {
    setError("");
    setProcessing(true);
    try {
      if (!file || file.size > 15 * 1024 * 1024)
        throw new Error("Result JSON limit is 15 MB.");
      setResult(
        validateResult(
          JSON.parse(await file.text()),
          frame.width,
          frame.height,
        ),
      );
      setMessage(
        "External result imported. Model metadata is supplied by the file and has not been independently verified.",
      );
    } catch (e) {
      setError(e.message);
    } finally {
      setProcessing(false);
    }
  }
  function exportMask() {
    const canvas = document.createElement("canvas");
    canvas.width = frame.width;
    canvas.height = frame.height;
    const ctx = canvas.getContext("2d");
    const data = ctx.createImageData(frame.width, frame.height);
    for (let i = 0; i < mask.length; i++)
      data.data.set([mask[i] * 255, mask[i] * 255, mask[i] * 255, 255], i * 4);
    ctx.putImageData(data, 0, 0);
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = "medxai-mask.png";
    a.click();
  }
  async function saveRun() {
    setMessage("");
    if (
      await mutate("experiments", "POST", {
        caseName: frame.name,
        imageSource: frame.source,
        modelName: result.modelName,
        resultSource: result.source,
        method: result.method,
        scalarTarget: result.scalarTarget,
        baseline: result.baseline,
        width: frame.width,
        height: frame.height,
        threshold,
        metrics,
      })
    )
      setMessage(
        "Run saved. Open Experiments to compare recorded thresholds and metrics.",
      );
  }
  const payload = {
    width: frame.width,
    height: frame.height,
    probabilities: Array.from(result.probabilities),
    ...(result.attributions
      ? { attributions: Array.from(result.attributions) }
      : {}),
    modelName: result.modelName,
    method: result.method,
    scalarTarget: result.scalarTarget,
    baseline: result.baseline,
  };
  return (
    <>
      <div className="section-intro">
        <div>
          <div className="eyebrow">EXPLAINABLE SEGMENTATION WORKBENCH</div>
          <h1>Inspect. Segment. Explain.</h1>
          <p>
            Explore masks, reference overlap and input attributions in one
            place.
          </p>
        </div>
        <span className="research-tag">Research prototype</span>
      </div>
      <div className="research-note">
        <strong>
          {result.source === "baseline"
            ? "Analytical demo, not a trained neural network."
            : "Imported model result — provenance supplied by the file."}
        </strong>
        <span>
          {result.source === "baseline"
            ? "Integrated Gradients is computed for a pixelwise logistic intensity baseline. No clinical performance is claimed."
            : "The app visualizes supplied probabilities and attributions; it does not execute or authenticate the external model."}
        </span>
      </div>
      <div className="panel imaging-controls">
        <label>
          Demo sample
          <select
            disabled={disabled}
            value={frame.source === "synthetic" ? frame.id : "local"}
            onChange={(e) => {
              selectFrame(createPhantom(e.target.value));
              setMessage("");
              setError("");
            }}
          >
            <option value="lesion">Synthetic lesion</option>
            <option value="organ">Synthetic organ</option>
            <option value="low-contrast">Low-contrast challenge</option>
            {frame.source === "local" && (
              <option value="local">Local raster</option>
            )}
          </select>
        </label>
        <label className="upload-button">
          <Upload size={15} />
          Image PNG/JPEG
          <input
            disabled={disabled}
            type="file"
            accept="image/png,image/jpeg"
            onChange={(e) => {
              uploadImage(e.target.files[0]);
              e.target.value = "";
            }}
          />
        </label>
        <label className="upload-button">
          <Upload size={15} />
          Reference mask
          <input
            disabled={disabled}
            type="file"
            accept="image/png,image/jpeg"
            onChange={(e) => {
              uploadReference(e.target.files[0]);
              e.target.value = "";
            }}
          />
        </label>
        <label className="upload-button">
          <Upload size={15} />
          Model result JSON
          <input
            disabled={disabled}
            type="file"
            accept=".json,application/json"
            onChange={(e) => {
              uploadResult(e.target.files[0]);
              e.target.value = "";
            }}
          />
        </label>
        <button
          className="icon-button"
          disabled={disabled}
          title="Restore analytical baseline"
          aria-label="Restore analytical baseline"
          onClick={() => setResult(runBaseline(frame))}
        >
          <RotateCcw size={17} />
        </button>
      </div>
      {processing && (
        <p role="status" className="operation-status">
          Processing local image…
        </p>
      )}
      {error && (
        <p role="alert" className="inline-error">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="operation-status">
          {message}
        </p>
      )}
      <div className="viewer-grid">
        <ImagePanel frame={frame} title="01 / Input image" />
        <ImagePanel
          frame={frame}
          mask={mask}
          mode="mask"
          opacity={opacity}
          title="02 / Predicted mask"
        />
        <ImagePanel
          frame={frame}
          mode="reference"
          title="03 / Reference mask"
        />
        <ImagePanel
          frame={frame}
          attributions={result.attributions}
          mode="explanation"
          opacity={opacity}
          title="04 / Attribution overlay"
        />
      </div>
      <div className="panel threshold-controls">
        <label>
          Mask threshold <strong>{threshold.toFixed(2)}</strong>
          <input
            aria-label="Mask threshold"
            type="range"
            min="0.05"
            max="0.95"
            step="0.01"
            value={threshold}
            onChange={(e) => setThreshold(Number(e.target.value))}
          />
        </label>
        <label>
          Overlay opacity <strong>{Math.round(opacity * 100)}%</strong>
          <input
            aria-label="Overlay opacity"
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={opacity}
            onChange={(e) => setOpacity(Number(e.target.value))}
          />
        </label>
        <div className="viewer-actions">
          <button className="button secondary" onClick={exportMask}>
            <Download size={15} />
            Mask PNG
          </button>
          <button
            className="button secondary"
            onClick={() => download("medxai-result.json", payload)}
          >
            Result JSON
          </button>
          <button className="button" disabled={disabled} onClick={saveRun}>
            <Save size={15} />
            {busy ? "Saving…" : "Save run"}
          </button>
        </div>
      </div>
      <div className="metrics segmentation-metrics">
        {[
          ["Dice", metrics?.dice],
          ["IoU", metrics?.iou],
          ["Precision", metrics?.precision],
          ["Recall", metrics?.recall],
        ].map(([name, value]) => (
          <div className="metric" key={name}>
            <div className="metric-top">{name}</div>
            <strong>{percent(value)}</strong>
            <small>
              {metrics
                ? "Against the displayed reference"
                : "Reference mask required"}
            </small>
          </div>
        ))}
      </div>
      <div className="panel provenance-panel">
        <div>
          <h2>Model & explanation provenance</h2>
          <p>
            Attribution explains a scalar model output; it is distinct from a
            segmentation mask.
          </p>
        </div>
        <dl>
          <dt>Model</dt>
          <dd>{result.modelName}</dd>
          <dt>Method</dt>
          <dd>{result.method}</dd>
          <dt>Scalar target</dt>
          <dd>{result.scalarTarget}</dd>
          <dt>Baseline</dt>
          <dd>{result.baseline}</dd>
          <dt>Coordinate system</dt>
          <dd>
            {frame.width} × {frame.height}, row-major pixels; metrics at this
            display resolution
          </dd>
        </dl>
      </div>
    </>
  );
}
