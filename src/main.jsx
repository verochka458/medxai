import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { WorkspaceProvider } from "./app/WorkspaceProvider";
import { App } from "./app/App";
import { ImagingProvider } from "./features/segmentation/ImagingProvider";
import "./styles.css";
import "./medxai.css";
createRoot(document.getElementById("root")).render(
  <StrictMode>
    <WorkspaceProvider>
      <ImagingProvider>
        <App />
      </ImagingProvider>
    </WorkspaceProvider>
  </StrictMode>,
);
