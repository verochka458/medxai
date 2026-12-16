/** Browser-only reference pipeline. The logistic baseline is NOT a deep network. */
export function createPhantom(kind = "lesion", size = 192) {
  const pixels = new Float32Array(size * size);
  const reference = new Uint8Array(size * size);
  const contrast = kind === "low-contrast" ? 0.16 : 0.42;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size,
        v = y / size,
        i = y * size + x;
      const body = ((u - 0.5) / 0.41) ** 2 + ((v - 0.5) / 0.46) ** 2;
      const region =
        kind === "organ"
          ? ((u - 0.51) / 0.23) ** 2 + ((v - 0.53) / 0.3) ** 2
          : ((u - 0.62) / 0.13) ** 2 + ((v - 0.42) / 0.17) ** 2;
      reference[i] = region < 1 ? 1 : 0;
      const texture =
        0.035 * Math.sin(x * 0.71 + y * 0.27) +
        0.025 * Math.cos(y * 0.53 - x * 0.23);
      const tissue =
        body < 1 ? 0.32 + 0.08 * Math.cos(u * 13) * Math.sin(v * 11) : 0.035;
      const softRegion = 1 / (1 + Math.exp(22 * (region - 1)));
      pixels[i] = Math.max(
        0,
        Math.min(1, tissue + contrast * softRegion + texture),
      );
    }
  }
  return {
    id: kind,
    name: `${kind} phantom`,
    source: "synthetic",
    width: size,
    height: size,
    originalWidth: size,
    originalHeight: size,
    pixels,
    reference,
  };
}
export const sigmoid = (x) => 1 / (1 + Math.exp(-x));
export function baselineProbability(pixels) {
  return Float32Array.from(pixels, (x) => sigmoid(12 * (x - 0.58)));
}
/** IG of F(x)=mean_i sigmoid(12*(x_i-.58)), with black baseline and trapezoidal integration. */
export function integratedGradients(pixels, steps = 64) {
  const n = pixels.length;
  return Float32Array.from(pixels, (x) => {
    let total = 0;
    for (let k = 0; k <= steps; k++) {
      const p = sigmoid(12 * ((x * k) / steps - 0.58));
      total += (k === 0 || k === steps ? 0.5 : 1) * 12 * p * (1 - p);
    }
    return (x * total) / steps / n;
  });
}
export function thresholdMask(probabilities, threshold) {
  return Uint8Array.from(probabilities, (p) => (p >= threshold ? 1 : 0));
}
export function segmentationMetrics(prediction, reference) {
  if (!reference) return null;
  if (prediction.length !== reference.length)
    throw new Error("Mask sizes must match.");
  let tp = 0,
    fp = 0,
    fn = 0;
  for (let i = 0; i < prediction.length; i++) {
    if (prediction[i] && reference[i]) tp++;
    else if (prediction[i]) fp++;
    else if (reference[i]) fn++;
  }
  // Empty/empty overlap is defined as 1; undefined precision/recall is represented as null.
  return {
    dice: 2 * tp + fp + fn ? (2 * tp) / (2 * tp + fp + fn) : 1,
    iou: tp + fp + fn ? tp / (tp + fp + fn) : 1,
    precision: tp + fp ? tp / (tp + fp) : null,
    recall: tp + fn ? tp / (tp + fn) : null,
    tp,
    fp,
    fn,
  };
}
export function validateResult(data, width, height) {
  if (!data || data.width !== width || data.height !== height)
    throw new Error(`Result dimensions must be ${width} × ${height}.`);
  const n = width * height;
  if (
    !Array.isArray(data.probabilities) ||
    data.probabilities.length !== n ||
    data.probabilities.some((p) => !Number.isFinite(p) || p < 0 || p > 1)
  )
    throw new Error(
      "Probabilities must contain one finite value in [0, 1] per pixel.",
    );
  if (
    typeof data.modelName !== "string" ||
    !data.modelName.trim() ||
    data.modelName.length > 120
  )
    throw new Error(
      "Result must identify its modelName (up to 120 characters).",
    );
  if (
    data.attributions !== undefined &&
    (!Array.isArray(data.attributions) ||
      data.attributions.length !== n ||
      data.attributions.some((a) => !Number.isFinite(a)))
  )
    throw new Error(
      "Attributions must contain one finite signed value per pixel.",
    );
  if (
    data.attributions &&
    (!data.method || !data.scalarTarget || !data.baseline)
  )
    throw new Error(
      "Attributions require method, scalarTarget and baseline metadata.",
    );
  for (const key of ["method", "scalarTarget", "baseline"])
    if (
      data[key] !== undefined &&
      (typeof data[key] !== "string" || data[key].length > 300)
    )
      throw new Error(`Invalid ${key} metadata.`);
  return {
    probabilities: Float32Array.from(data.probabilities),
    attributions: data.attributions
      ? Float32Array.from(data.attributions)
      : null,
    modelName: data.modelName.trim(),
    method: data.method || "Not supplied",
    scalarTarget: data.scalarTarget || "Not supplied",
    baseline: data.baseline || "Not supplied",
    source: "imported",
  };
}
export function runBaseline(frame) {
  return {
    probabilities: baselineProbability(frame.pixels),
    attributions: integratedGradients(frame.pixels),
    modelName: "Logistic intensity baseline (not DL)",
    method: "Integrated Gradients · 64 steps",
    scalarTarget: "Mean foreground probability over all pixels",
    baseline: "Black image (all intensities 0)",
    source: "baseline",
  };
}
