import { createContext, useContext, useMemo, useState } from "react";
import {
  createPhantom,
  runBaseline,
  thresholdMask,
  segmentationMetrics,
} from "../../shared/segmentation";
const ImagingContext = createContext(null);
export function ImagingProvider({ children }) {
  const [frame, setFrame] = useState(() => createPhantom());
  const [result, setResult] = useState(() => runBaseline(frame));
  const [threshold, setThreshold] = useState(0.5);
  const mask = useMemo(
    () => thresholdMask(result.probabilities, threshold),
    [result, threshold],
  );
  const metrics = useMemo(
    () => segmentationMetrics(mask, frame.reference),
    [mask, frame.reference],
  );
  function selectFrame(next) {
    setFrame(next);
    setResult(runBaseline(next));
  }
  return (
    <ImagingContext.Provider
      value={{
        frame,
        result,
        threshold,
        setThreshold,
        mask,
        metrics,
        selectFrame,
        setResult,
        setReference: (reference) => setFrame((old) => ({ ...old, reference })),
      }}
    >
      {children}
    </ImagingContext.Provider>
  );
}
export function useImaging() {
  const context = useContext(ImagingContext);
  if (!context) throw new Error("ImagingProvider is missing");
  return context;
}
