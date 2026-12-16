import test from "node:test";
import assert from "node:assert/strict";
import {
  createPhantom,
  baselineProbability,
  integratedGradients,
  thresholdMask,
  segmentationMetrics,
  validateResult,
  sigmoid,
} from "../src/shared/segmentation.js";
test("synthetic phantoms are deterministic and contain a nonempty reference", () => {
  const a = createPhantom("lesion", 32),
    b = createPhantom("lesion", 32);
  assert.deepEqual(a.pixels, b.pixels);
  assert.ok(a.reference.some(Boolean));
  assert.ok(a.reference.some((x) => !x));
  assert.equal(a.pixels.length, 1024);
});
test("Dice and IoU match known confusion counts", () => {
  const m = segmentationMetrics([1, 1, 0, 0], [1, 0, 1, 0]);
  assert.equal(m.dice, 0.5);
  assert.equal(m.iou, 1 / 3);
  assert.equal(m.precision, 0.5);
  assert.equal(m.recall, 0.5);
  assert.deepEqual([m.tp, m.fp, m.fn], [1, 1, 1]);
});
test("absent reference and undefined precision are not fabricated zeroes", () => {
  assert.equal(segmentationMetrics([0], null), null);
  const empty = segmentationMetrics([0, 0], [0, 0]);
  assert.equal(empty.dice, 1);
  assert.equal(empty.iou, 1);
  assert.equal(empty.precision, null);
  assert.equal(empty.recall, null);
  assert.throws(() => segmentationMetrics([1], [1, 0]), /sizes/);
});
test("increasing threshold cannot increase predicted foreground", () => {
  const probabilities = baselineProbability(createPhantom().pixels);
  const low = thresholdMask(probabilities, 0.2),
    high = thresholdMask(probabilities, 0.8);
  assert.ok(high.reduce((a, b) => a + b, 0) < low.reduce((a, b) => a + b, 0));
});
test("Integrated Gradients approximately satisfies completeness for its actual target", () => {
  const pixels = Float32Array.from([0, 0.1, 0.4, 0.8, 1]);
  const p = baselineProbability(pixels);
  const ig = integratedGradients(pixels);
  const delta = p.reduce((a, b) => a + b, 0) / p.length - sigmoid(-12 * 0.58);
  assert.ok(Math.abs(ig.reduce((a, b) => a + b, 0) - delta) < 0.0001);
  assert.equal(ig[0], 0);
});
test("external results require matching dimensions, valid probabilities and attribution provenance", () => {
  const result = {
    width: 2,
    height: 1,
    modelName: "Test external model",
    probabilities: [0.2, 0.9],
  };
  assert.equal(validateResult(result, 2, 1).attributions, null);
  assert.throws(() => validateResult(result, 1, 2), /dimensions/);
  assert.throws(
    () => validateResult({ ...result, probabilities: [1.1, 0.2] }, 2, 1),
    /Probabilities/,
  );
  assert.throws(
    () => validateResult({ ...result, attributions: [1, 2] }, 2, 1),
    /metadata/,
  );
  const valid = validateResult(
    {
      ...result,
      attributions: [-0.1, 0.2],
      method: "IG",
      scalarTarget: "ROI probability",
      baseline: "Black",
    },
    2,
    1,
  );
  assert.equal(valid.source, "imported");
  assert.ok(valid.attributions[0] < 0);
});
