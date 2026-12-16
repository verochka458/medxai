export function Method() {
  return (
    <>
      <div className="section-intro">
        <div>
          <div className="eyebrow">METHOD AND RESEARCH DESIGN</div>
          <h1>From baseline to explainable deep learning</h1>
          <p>
            A clear boundary between the working prototype and the dissertation
            research plan.
          </p>
        </div>
      </div>
      <div className="method-grid">
        <article className="panel method-card">
          <span className="source-tag">IMPLEMENTED</span>
          <h2>Analytical reference pipeline</h2>
          <p>
            The demo predictor is pᵢ = sigmoid(12 × (xᵢ − 0.58)). Thresholding p
            produces a binary foreground mask. This is a transparent intensity
            baseline, not a learned neural network.
          </p>
          <h3>Integrated Gradients</h3>
          <p>
            For the scalar F(x) = meanᵢ pᵢ, the app integrates input gradients
            along the straight path from an all-black baseline to the input. A
            64-step trapezoidal approximation produces signed, pixel-level
            attributions.
          </p>
          <pre>IGᵢ(x) = (xᵢ − x′ᵢ) × ∫₀¹ ∂F(x′ + α(x−x′))/∂xᵢ dα</pre>
          <p>
            The explanation target does not depend on the display threshold.
            Changing the threshold changes overlap metrics, not the underlying
            probability map or attribution.
          </p>
        </article>
        <article className="panel method-card">
          <span className="source-tag planned">PROPOSED RESEARCH</span>
          <h2>U-Net + region-targeted attribution</h2>
          <p>
            A candidate dissertation pipeline uses a U-Net segmentation backbone
            and post-hoc Integrated Gradients for a predefined anatomical class
            and fixed region of interest. The scalar target, reference image and
            preprocessing must be recorded with every explanation.
          </p>
          <h3>Evaluation plan</h3>
          <p>
            Split data by patient before preprocessing. Select thresholds on
            validation data, then evaluate a locked test split. Compare
            segmentation overlap and attribution faithfulness under
            perturbation; inspect baseline sensitivity and model-randomization
            controls.
          </p>
          <p>
            This design is a research direction, not a demonstrated novel
            method. Model training, dataset selection, ablations and empirical
            evidence remain to be completed.
          </p>
        </article>
        <article className="panel method-card">
          <h2>Segmentation metrics</h2>
          <pre>
            Dice = 2TP / (2TP + FP + FN)
            <br />
            IoU = TP / (TP + FP + FN)
          </pre>
          <p>
            Metrics are computed from binary masks at the displayed resolution.
            No reference means N/A. Empty prediction and empty reference give
            overlap 1; undefined precision or recall is N/A.
          </p>
          <p>
            Dice measures overlap. It does not establish that an explanation is
            faithful or clinically useful.
          </p>
        </article>
        <article className="panel method-card">
          <h2>Importing a real model result</h2>
          <p>
            Load a raster image, then import JSON containing matching width,
            height and row-major probabilities in [0,1]. Optional signed
            attributions require method, scalarTarget and baseline metadata.
            Model names are caller-supplied and not independently verified.
          </p>
          <p>
            The app supports visualization of externally computed results. It
            does not train U-Net, load model weights, decode DICOM/NIfTI or
            perform GPU inference.
          </p>
          <h3>Primary sources</h3>
          <p>
            <a
              href="https://arxiv.org/abs/1505.04597"
              target="_blank"
              rel="noreferrer"
            >
              Ronneberger et al. — U-Net (2015)
            </a>
            <br />
            <a
              href="https://arxiv.org/abs/1703.01365"
              target="_blank"
              rel="noreferrer"
            >
              Sundararajan et al. — Integrated Gradients (2017)
            </a>
          </p>
        </article>
      </div>
    </>
  );
}
