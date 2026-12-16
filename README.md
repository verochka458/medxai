# MedXAI — Explainable Medical Image Segmentation

**Assignment 1: modular frontend architecture**, adapted to the dissertation topic:

> Development of an Explainable Deep Learning Method for Medical Image Segmentation
>
> Разработка метода интерпретируемого глубокого обучения для сегментации медицинских изображений
>
> Медициналық кескіндерді сегменттеуге арналған түсіндірмелі терең оқыту әдісін әзірлеу

MedXAI is a working React research frontend with a segmentation viewer, input attribution, reference-based metrics, persistent experiment records and research planning. It is a frontend prototype aligned with the dissertation, not a completed dissertation method or trained clinical model.

## Quick start

Install Node.js **22.12+** (Node 22 LTS recommended), extract the entire ZIP and open **RUN.cmd** on Windows. Open **http://127.0.0.1:3001** after the server starts. Keep its terminal open; stop with Ctrl+C.

The included `dist/` is ready to run with Node alone. No npm dependency download, API key, GPU or patient dataset is needed for that demonstration.

For development and reproducible verification:

```sh
npm ci
npm test
npm run build
npm start
```

Production: http://127.0.0.1:3001. Development: `npm run dev`, then http://127.0.0.1:5173. Vite proxies `/api` to the Node server. Use one server per data file and keep ports 3001/5173 available.

## Working features

| Module                  | Behavior                                                                                                                            |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Overview                | Research overview, current segmentation preview and actual record/task counts                                           |
| Segmentation            | Three deterministic phantoms; local PNG/JPEG import; predicted/reference masks; attribution overlay; threshold and opacity controls |
| Metrics                 | Dice, IoU, precision and recall computed from the current binary masks; N/A without a reference                                     |
| Explanations            | Numerically computed Integrated Gradients for the analytical baseline, or signed attributions imported with external results        |
| Experiments             | Save/delete/filter/export run records; preserve model, explanation, threshold and reference-metric provenance                       |
| Research projects/tasks | CRUD and filtering for backbone, explainability and evaluation work                                                                 |
| Method & evidence       | Implemented formulas, proposed U-Net research direction and primary references                                                      |
| Activity/settings       | Shared change feed, mark-read controls and local researcher profile                                                                 |

### What the demo actually computes

The predictor is the transparent, **non-deep-learning** baseline `p_i = sigmoid(12 * (x_i - 0.58))`, where intensities are in `[0,1]`. Thresholding probabilities creates a foreground mask. Synthetic phantoms contain generated reference masks; they are not patient scans.

Integrated Gradients is calculated for `F(x) = mean(p_i)` along the straight path from a black image to the input, using 64 trapezoidal integration steps and the analytical derivative of the logistic function. It is a real attribution calculation for this specific baseline, **not U-Net inference or a fabricated Grad-CAM map**. The heatmap explains the fixed scalar target, so it does not change merely because the display threshold changes. Overlay colors use signed values normalized by maximum absolute attribution for display; the exported values remain raw.

Dice = `2TP / (2TP + FP + FN)`; IoU = `TP / (TP + FP + FN)`. Empty/empty overlap is defined as 1. Undefined precision or recall is `null` (N/A). Counts and metrics are measured at the displayed resolution, not in physical units. The server recomputes saved metrics from supplied confusion counts; those counts remain client-supplied and are not independently verified against image files.

## Import/export workflow

1. Open Segmentation and choose a phantom, or load a local PNG/JPEG. Images remain in browser memory; the app does not upload image pixels to the API.
2. For local images, load a matching black-and-white reference mask. The original dimensions must match. Foreground is defined by red-channel intensity >=128, so use a grayscale binary mask.
3. Raster images are converted to luminance and downscaled so the longest side is at most 256 pixels, preserving aspect ratio. References use the same dimensions and nearest-neighbor resizing. The original source dimensions are retained for validation. Images up to 10 MB and 40 million decoded pixels are accepted; JSON results up to 15 MB are accepted.
4. Optionally import a result JSON with probabilities from an external segmentation model. Results must match the current displayed dimensions and be spatially aligned to the displayed image. Dimension checks cannot establish anatomical alignment.
5. Adjust threshold/opacity, inspect metrics and select Save run. Only metadata and summary metrics are persisted.
6. Export Mask PNG, Result JSON or experiment-record JSON. The downloaded mask has display dimensions. Exports do not contain the input image; keep the image and preprocessing record alongside them for reproducibility.

Result contract (illustrative 2×2 case):

```json
{
  "width": 2,
  "height": 2,
  "modelName": "External U-Net checkpoint identifier",
  "probabilities": [0.1, 0.8, 0.9, 0.2],
  "attributions": [-0.01, 0.02, 0.03, -0.01],
  "method": "Integrated Gradients",
  "scalarTarget": "Mean foreground probability in a fixed ROI",
  "baseline": "Black image after recorded preprocessing"
}
```

Arrays use row-major order, one finite value per pixel. Probabilities must be in `[0,1]`. Attributions are optional; without them the app displays no explanation rather than inventing one. If supplied, signed attribution values require method, scalarTarget and baseline metadata. Model names and method descriptions are caller-supplied, not authenticated.

The `examples/` folder contains `phantom.png`, `reference.png` and `model-result.json`. These are matching **synthetic analytical-baseline** assets, not pretrained U-Net results. Load them in that order to demonstrate all import controls.

## Architecture

```text
src/
  app/                         Navigation, workspace Context and pure reducer
  features/
    segmentation/
      ImagingProvider.jsx      Image/result/threshold state, persists across navigation
      Segmentation.jsx         Import/export, controls and orchestration
      ImagePanel.jsx           Canvas presenter for masks and attributions
    experiments/               Persistent experiment table and export
    dashboard/                 Dissertation overview and live counters
    projects/ tasks/           Research planning features
    method/                    Method description and evidence boundary
    notifications/ settings/   Activity feed and profile
  shared/
    segmentation.js            Pure phantom, prediction, IG, metrics and validation functions
    api.js                     Fetch adapter and HTTP error normalization
    analytics.js               Pure task selectors
    ui.jsx                     Shared native modal and empty states
server/                        Node REST service, validation, JSON persistence
tests/                         Domain, attribution and API verification
docs/                          Six-page report, architecture and Russian defense guide
examples/                      Matching local import assets
```

WorkspaceProvider injects persistent metadata and serialized mutation operations. ImagingProvider injects ephemeral image state. This separation prevents changing an image or threshold from triggering metadata requests. ImagePanel is a rendering presenter; the segmentation container handles files and actions, while domain math has no React or network dependency. Research features depend on shared contracts; Dashboard intentionally reuses ImagePanel.

REST snapshots contain tasks, projects, profile, notifications and experiments. A snapshot commits after all reads succeed. Generation tokens ignore stale reads; a ref lock serializes writes. A confirmed write is followed by a fresh snapshot, updating experiment lists, overview counts and activity together. A write that succeeds before a failed refresh is reported as saved, with a refresh instruction. Browser imaging state survives section navigation, but not a full page reload.

## REST and persistence

| Method         | Endpoint             | Meaning                                |
| -------------- | -------------------- | -------------------------------------- |
| GET / POST     | /api/experiments     | List / record metadata and metrics     |
| DELETE         | /api/experiments/:id | Delete one run                         |
| GET / POST     | /api/tasks           | List / create research task            |
| PATCH / DELETE | /api/tasks/:id       | Update / delete task                   |
| GET / POST     | /api/projects        | List / create research project         |
| DELETE         | /api/projects/:id    | Delete an empty project                |
| GET / PATCH    | /api/profile         | Read / update local researcher profile |
| GET / PATCH    | /api/notifications   | Read activity / mark all as read       |

Creates return 201; successful reads/updates/deletes return 200. Errors use `{ "message": "..." }` and appropriate 400/404/405/409/413/500/503 statuses. The footer Test API error triggers `/api/tasks?fail=1`; Try again recovers. API calls have a 350 ms demo delay to expose loading.

The API persists to ignored `server/data.json` using a temporary file and rename. Stop the server and remove only that generated file to reset. New workspaces have no experiment results. Seed research tasks are illustrative planning examples, not proof that dissertation milestones have been completed.

## Validation and limitations

`npm test` includes 13 test cases covering CRUD, reference integrity, failure recovery, persistence, deterministic phantoms, known overlap counts, missing-reference behavior, monotone thresholding, approximate IG completeness and external-result validation. The experiment API rejects invalid provenance/counts and recalculates metrics. `npm run build` produces the production bundle.

The proposed dissertation extension is U-Net plus region-targeted attribution and a documented evaluation protocol. **No neural-network weights, medical training dataset, GPU inference, clinical validation or established research novelty are included.** There is no authentication, DICOM/NIfTI decoder, multi-class/3D segmentation, patient-level aggregation or collaborative backend. Heatmap overlap is not a faithfulness measure or medical conclusion.

One workspace Context and full refetches are appropriate for this assignment, but larger projects should use narrower subscriptions or Redux Toolkit/RTK Query, paginated records, image object storage and a model-service contract. A production research pipeline needs explicit patient-level splits, locked test sets, preprocessing provenance, dataset approval and appropriate access control. These are future requirements, not claims about the demo.

## GitHub and defense

Repository: https://github.com/verochka458/medxai

The repository is private. Give the evaluator access before submitting its URL. To obtain the source:

```sh
git clone https://github.com/verochka458/medxai.git
cd medxai
npm ci
npm run build
npm start
```

Submit the repository URL together with `docs/technical-report.pdf`. `.gitignore` excludes dependencies, compiled output and generated runtime data; the ZIP includes compiled output for convenience. Use `docs/DEFENSE-RU.md` for the individual 5–7 minute defense.

## Sources

- Ronneberger et al. (2015), U-Net: https://arxiv.org/abs/1505.04597
- Sundararajan et al. (2017), Integrated Gradients: https://arxiv.org/abs/1703.01365
- React reducer and Context: https://react.dev/learn/scaling-up-with-reducer-and-context

Dependency versions are pinned in package.json and package-lock.json. Optional Google Fonts have system-font fallbacks; all segmentation calculations run locally.
