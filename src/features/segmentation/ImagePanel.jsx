import { useEffect, useRef } from "react";
export function ImagePanel({
  frame,
  mask,
  attributions,
  mode = "input",
  opacity = 0.55,
  title,
}) {
  const ref = useRef(null);
  useEffect(() => {
    const ctx = ref.current.getContext("2d");
    const data = ctx.createImageData(frame.width, frame.height);
    let max = 0;
    if (attributions)
      for (const value of attributions) max = Math.max(max, Math.abs(value));
    for (let i = 0; i < frame.pixels.length; i++) {
      const grey = Math.round(frame.pixels[i] * 255);
      let color = [grey, grey, grey];
      if (mode === "mask" && mask[i])
        color = [
          grey * (1 - opacity) + 45 * opacity,
          grey * (1 - opacity) + 211 * opacity,
          grey * (1 - opacity) + 176 * opacity,
        ];
      if (mode === "reference" && frame.reference?.[i])
        color = [
          grey * 0.45 + 245 * 0.55,
          grey * 0.45 + 168 * 0.55,
          grey * 0.45 + 80 * 0.55,
        ];
      if (mode === "explanation" && attributions && max) {
        const a = attributions[i] / max;
        const alpha = Math.abs(a) * opacity;
        const rgb = a >= 0 ? [255, 100, 55] : [58, 145, 255];
        color = color.map((c, k) => c * (1 - alpha) + rgb[k] * alpha);
      }
      data.data.set([...color.map(Math.round), 255], i * 4);
    }
    ctx.putImageData(data, 0, 0);
  }, [frame, mask, attributions, mode, opacity]);
  return (
    <figure className="image-panel">
      <figcaption>
        {title}
        <span>
          {frame.width} × {frame.height}
        </span>
      </figcaption>
      <canvas
        ref={ref}
        width={frame.width}
        height={frame.height}
        role="img"
        aria-label={`${title}: ${frame.name}`}
      />
      <div className="image-legend">
        {mode === "mask"
          ? "Green: predicted foreground"
          : mode === "reference"
            ? frame.reference
              ? "Amber: reference foreground"
              : "No reference mask supplied"
            : mode === "explanation"
              ? attributions
                ? "Red: positive · blue: negative attribution"
                : "No attribution map supplied"
              : frame.source === "synthetic"
                ? "Synthetic 2D phantom · not a patient scan"
                : "Local raster image · browser memory only"}
      </div>
    </figure>
  );
}
